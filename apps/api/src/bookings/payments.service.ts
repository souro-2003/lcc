import { Injectable, Logger } from "@nestjs/common";
import { randomBytes } from "crypto";
import { PrismaService } from "../prisma.service";
import { BookingMail } from "../mail/booking-mail";

// Card payments through SumUp's hosted payment page.
// Needs SUMUP_API_KEY (secret) and SUMUP_MERCHANT_CODE in the API's settings.
//
// Rules that keep every payment correct:
// 1. Every payment page has its own Payment row, saved BEFORE SumUp is asked, with a unique reference.
//    If SumUp's answer is lost, the page can still be found again by that reference.
// 2. Money is only counted after asking SumUp directly and getting status PAID for our merchant, in GBP.
//    A redirect, a notice or a page refresh on its own never marks a booking paid.
// 3. Each Payment row is counted at most once, inside one database transaction together with the
//    booking's total. Notices, refreshes and checks can arrive many times and in any order.
// 4. Only one payment page is open per booking at a time, and one request works on a booking at a time.
//    Starting payment again re-uses the open page for the same amount, or closes the old one first.
//    A page that cannot be closed blocks a new one.
// 5. Anything unfinished (closed tab, failed card, no answer) leaves the booking unpaid.

const API = process.env.SUMUP_API_BASE || "https://api.sumup.com/v0.1";
const PAGE_MINUTES = 60; // a SumUp payment page stops taking payments after this
const REUSE_MARGIN_MS = 10 * 60 * 1000; // re-use an open page only if it has at least this long left
const OPEN = ["CREATING", "PENDING"];

type SumUpCheckout = {
  id: string;
  status?: string;
  amount?: number;
  currency?: string;
  merchant_code?: string;
  checkout_reference?: string;
  hosted_checkout_url?: string;
  transactions?: { id?: string; transaction_code?: string; status?: string }[];
  message?: string;
  error_code?: string;
};
type PaymentRow = { id: string; bookingId: string; reference: string; checkoutId: string; status: string; amountPence: number; counted: boolean; createdAt: Date };
type BookingIn = { id: string; ref: string; amountPaidPence: number };
export type CheckoutResult = { kind: "pay" | "offline" | "done" | "busy"; url: string };

class SumUpDown extends Error {}

const gbp = (p: number) => `£${(p / 100).toFixed(2)}`;

@Injectable()
export class PaymentsService {
  private readonly log = new Logger("SumUp");

  constructor(
    private readonly db: PrismaService,
    private readonly mail: BookingMail
  ) {}

  ready() {
    return !!(process.env.SUMUP_API_KEY && process.env.SUMUP_MERCHANT_CODE);
  }

  siteUrl() {
    return (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  }

  private resultUrl(ref: string, state?: string) {
    return `${this.siteUrl()}/booking/result?ref=${encodeURIComponent(ref)}${state ? `&state=${state}` : ""}`;
  }

  // One call to SumUp. Throws SumUpDown when SumUp cannot be reached or takes too long.
  private async sumup(method: string, path: string, body?: unknown) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(`${API}${path}`, {
        method,
        headers: { Authorization: `Bearer ${process.env.SUMUP_API_KEY}`, "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: ctrl.signal,
      });
      const text = await res.text();
      let data: unknown = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = {};
      }
      if (res.status >= 500 || res.status === 429) throw new SumUpDown(`SumUp answered ${res.status}`);
      return { ok: res.ok, status: res.status, data };
    } catch (e) {
      if (e instanceof SumUpDown) throw e;
      throw new SumUpDown((e as Error).name === "AbortError" ? "SumUp took too long to answer" : (e as Error).message);
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------- Counting money (the only place a booking's paid amount changes) ----------

  // Counts one Payment row on its booking. Safe to call any number of times, at the same time:
  // the row is claimed with counted=false inside the transaction, so only one call can count it.
  private async settle(paymentId: string, paidPence: number, extra: { checkoutId?: string; note?: string; transactionCode?: string } = {}) {
    const done = await this.db.$transaction(async (tx) => {
      const claim = await tx.payment.updateMany({
        where: { id: paymentId, counted: false },
        data: { counted: true, status: "PAID", paidPence, paidAt: new Date(), ...(extra.checkoutId ? { checkoutId: extra.checkoutId } : {}), ...(extra.transactionCode ? { transactionCode: extra.transactionCode } : {}) },
      });
      if (claim.count !== 1) return null;
      const p = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
      const before = await tx.booking.findUniqueOrThrow({ where: { id: p.bookingId }, select: { status: true } });
      const b = await tx.booking.update({ where: { id: p.bookingId }, data: { amountPaidPence: { increment: paidPence } } });

      let status = b.status;
      if (status !== "CANCELLED") status = b.amountPaidPence >= b.totalPence ? "PAID" : b.amountPaidPence > 0 ? "PARTIAL" : status;
      if (status !== b.status) await tx.booking.update({ where: { id: b.id }, data: { status } });

      const notes: string[] = [];
      if (extra.note) notes.push(extra.note);
      if (b.amountPaidPence > b.totalPence) notes.push(`Overpaid: booking total ${gbp(b.totalPence)}, paid ${gbp(b.amountPaidPence)}. Refund the difference in SumUp.`);
      if (b.status === "CANCELLED") notes.push("Paid after the booking was cancelled. Check and refund in SumUp if needed.");
      if (notes.length) await tx.payment.update({ where: { id: paymentId }, data: { note: notes.join(" ") } });

      const first = ["LEAD", "UNPAID"].includes(before.status) && (status === "PAID" || status === "PARTIAL");
      if (first && b.couponCode) await tx.coupon.updateMany({ where: { code: b.couponCode }, data: { usedCount: { increment: 1 } } });
      return { bookingId: b.id, first, cancelled: status === "CANCELLED", overpaid: b.amountPaidPence > b.totalPence };
    });
    if (!done) return false;
    if (done.overpaid || done.cancelled) this.log.warn(`Check booking ${done.bookingId}: money came in that was not expected`);
    // The email never decides whether the payment counts: a failed email is only logged
    if (!done.cancelled) {
      await this.mail.send(done.bookingId, done.first ? "first" : "payment").catch((e) => this.log.warn(`Payment email not sent: ${(e as Error).message}`));
    }
    return true;
  }

  // Money taken by phone, bank transfer or cash, recorded in the admin panel
  // The form's token makes a double press count once (the reference is unique)
  async recordManual(bookingId: string, amountPence: number, note = "Recorded by the team", token = "") {
    if (!Number.isInteger(amountPence) || amountPence <= 0) return false;
    const reference = `manual-${token.replace(/[^\w-]/g, "") || randomBytes(9).toString("hex")}`;
    const p = await this.db.payment
      .create({ data: { bookingId, method: "MANUAL", reference, amountPence, status: "CREATING" } })
      .catch((e: { code?: string }) => {
        if (e.code === "P2002") return null;
        throw e;
      });
    if (!p) return false;
    return this.settle(p.id, amountPence, { note });
  }

  // Nothing to pay today (for example a 100% discount code). One row per booking, however often it is pressed.
  async confirmFree(bookingId: string) {
    const p = await this.db.payment
      .create({ data: { bookingId, method: "MANUAL", reference: `free-${bookingId}`, amountPence: 0, status: "CREATING" } })
      .catch((e: { code?: string }) => {
        if (e.code === "P2002") return null;
        throw e;
      });
    return p ? this.settle(p.id, 0, { note: "Nothing to pay today" }) : false;
  }

  // ---------- Reading SumUp ----------

  // Brings one Payment row in line with SumUp. Returns its status after the check.
  private async check(p: PaymentRow): Promise<string> {
    if (p.counted) return "PAID";
    let c: SumUpCheckout | null = null;

    if (p.checkoutId) {
      const r = await this.sumup("GET", `/checkouts/${encodeURIComponent(p.checkoutId)}`);
      if (r.status === 404) {
        await this.mark(p.id, "FAILED", "SumUp has no record of this payment page");
        return "FAILED";
      }
      if (!r.ok) throw new SumUpDown(`SumUp answered ${r.status}`);
      c = r.data as SumUpCheckout;
    } else {
      // SumUp's answer to "create" was lost: look the page up by our reference
      const r = await this.sumup("GET", `/checkouts?checkout_reference=${encodeURIComponent(p.reference)}`);
      if (!r.ok) throw new SumUpDown(`SumUp answered ${r.status}`);
      const list = (Array.isArray(r.data) ? r.data : []) as SumUpCheckout[];
      c = list.find((x) => x.checkout_reference === p.reference) ?? null;
      if (!c) {
        // Never created. Give a slow answer two minutes before deciding.
        if (Date.now() - p.createdAt.getTime() > 2 * 60 * 1000) {
          await this.mark(p.id, "FAILED", "SumUp did not create the payment page");
          return "FAILED";
        }
        return "CREATING";
      }
      await this.db.payment.updateMany({ where: { id: p.id, counted: false }, data: { checkoutId: c.id, hostedUrl: c.hosted_checkout_url ?? "" } });
    }
    return this.apply(p, c);
  }

  // Acts on what SumUp says about a payment page
  private async apply(p: PaymentRow, c: SumUpCheckout): Promise<string> {
    const status = String(c.status ?? "").toUpperCase();
    if (c.checkout_reference && p.reference && !p.reference.startsWith("legacy-") && c.checkout_reference !== p.reference) {
      await this.mark(p.id, "FAILED", "SumUp returned a different reference. Not counted.");
      this.log.error(`Reference mismatch on payment ${p.id}`);
      return "FAILED";
    }
    if (status === "PAID") {
      if (c.merchant_code && c.merchant_code !== process.env.SUMUP_MERCHANT_CODE) {
        await this.mark(p.id, "FAILED", `Paid to another SumUp account (${c.merchant_code}). Not counted.`);
        this.log.error(`Merchant mismatch on payment ${p.id}`);
        return "FAILED";
      }
      if ((c.currency ?? "GBP").toUpperCase() !== "GBP") {
        await this.mark(p.id, "FAILED", `Paid in ${c.currency}, not GBP. Not counted, check SumUp.`);
        return "FAILED";
      }
      const paid = Math.round(Number(c.amount ?? 0) * 100);
      if (!Number.isFinite(paid) || paid <= 0) {
        await this.mark(p.id, "FAILED", "SumUp reported a paid page with no amount. Not counted, check SumUp.");
        return "FAILED";
      }
      const note = p.amountPence && paid !== p.amountPence ? `Asked for ${gbp(p.amountPence)} but SumUp took ${gbp(paid)}.` : undefined;
      const tx = c.transactions?.find((t) => String(t.status).toUpperCase() === "SUCCESSFUL") ?? c.transactions?.[0];
      await this.settle(p.id, paid, { checkoutId: c.id, note, transactionCode: String(tx?.transaction_code ?? tx?.id ?? "").slice(0, 60) });
      return "PAID";
    }
    if (status === "FAILED" || status === "EXPIRED") {
      await this.mark(p.id, status, status === "FAILED" ? "Card payment did not go through" : "Payment page expired unpaid");
      return status;
    }
    // PENDING: the page is still open and unpaid
    await this.db.payment.updateMany({ where: { id: p.id, counted: false, status: { in: OPEN } }, data: { status: "PENDING" } });
    return "PENDING";
  }

  private async mark(id: string, status: string, note: string) {
    await this.db.payment.updateMany({ where: { id, counted: false }, data: { status, note } });
  }

  // Old bookings started before Payment rows existed kept the SumUp id on the booking
  private async adoptLegacy(bookingId: string) {
    const b = await this.db.booking.findUnique({ where: { id: bookingId }, select: { stripeSessionId: true, paidSessionId: true } });
    if (!b?.stripeSessionId || b.stripeSessionId === b.paidSessionId) return;
    const exists = await this.db.payment.findFirst({ where: { checkoutId: b.stripeSessionId }, select: { id: true } });
    if (exists) return;
    await this.db.payment
      .create({ data: { bookingId, reference: `legacy-${b.stripeSessionId}`, checkoutId: b.stripeSessionId, status: "PENDING", amountPence: 0 } })
      .catch(() => undefined); // another call made it first
  }

  // Checks every unfinished SumUp payment of one booking. Throws SumUpDown if SumUp cannot be reached.
  async syncBooking(bookingId: string) {
    if (!this.ready() || !bookingId) return;
    await this.adoptLegacy(bookingId);
    const open = await this.db.payment.findMany({ where: { bookingId, method: "SUMUP", status: { in: OPEN }, counted: false } });
    for (const p of open) await this.check(p);
  }

  // Safety net for notices that never arrived: checks unfinished payments from the last 7 days
  async reconcile(limit = 20) {
    if (!this.ready()) return { checked: 0 };
    const open = await this.db.payment.findMany({
      where: { method: "SUMUP", status: { in: OPEN }, counted: false, createdAt: { gt: new Date(Date.now() - 7 * 86400000) } },
      orderBy: { updatedAt: "asc" },
      take: limit,
    });
    let checked = 0;
    for (const p of open) {
      try {
        await this.check(p);
        checked++;
      } catch (e) {
        this.log.warn(`Check of payment ${p.id} failed: ${(e as Error).message}`);
        if (e instanceof SumUpDown) break;
      }
    }
    return { checked };
  }

  // SumUp's notice for one payment page. Throws if it could not be checked, so SumUp sends it again.
  async confirmCheckout(checkoutId: string) {
    if (!this.ready() || !checkoutId) return;
    let p = await this.db.payment.findFirst({ where: { checkoutId } });
    if (!p) {
      const legacy = await this.db.booking.findFirst({ where: { stripeSessionId: checkoutId }, select: { id: true } });
      if (!legacy) return; // not one of ours: ignore
      await this.adoptLegacy(legacy.id);
      p = await this.db.payment.findFirst({ where: { checkoutId } });
      if (!p) return;
    }
    if (p.counted) return;
    await this.check(p);
  }

  // Latest SumUp attempt of a booking, for the result page
  async latest(bookingId: string) {
    const p = await this.db.payment.findFirst({ where: { bookingId, method: "SUMUP" }, orderBy: { createdAt: "desc" }, select: { status: true } });
    return p?.status ?? null;
  }

  // ---------- Starting a payment ----------

  // Gives the candidate a SumUp payment page for the amount.
  // One booking is handled by one request at a time (a lease on the booking), so double clicks, two tabs
  // and retries cannot open two pages. Different bookings never wait for each other.
  async createCheckout(booking: BookingIn, amountPence: number, description: string): Promise<CheckoutResult> {
    if (!this.ready()) return { kind: "offline", url: this.resultUrl(booking.ref, "offline") };
    if (!Number.isInteger(amountPence) || amountPence <= 0) return { kind: "busy", url: this.resultUrl(booking.ref) };
    const lock = await this.lock(booking.id);
    if (!lock) return { kind: "busy", url: this.resultUrl(booking.ref) };
    try {
      return await this.createLocked(booking, amountPence, description);
    } catch (e) {
      this.log.warn(`Payment page not made for ${booking.ref}: ${(e as Error).message}`);
      return e instanceof SumUpDown ? { kind: "offline", url: this.resultUrl(booking.ref, "offline") } : { kind: "busy", url: this.resultUrl(booking.ref) };
    } finally {
      await this.db.booking.updateMany({ where: { id: booking.id, payLockUntil: lock }, data: { payLockUntil: null } }).catch(() => undefined);
    }
  }

  // A short lease on the booking, taken with one atomic update. It holds no database connection while
  // waiting, and a lease left behind by a crash runs out by itself after 90 seconds.
  private async lock(bookingId: string) {
    const until = Date.now() + 25000;
    while (Date.now() < until) {
      const lease = new Date(Date.now() + 90000);
      const got = await this.db.booking.updateMany({
        where: { id: bookingId, OR: [{ payLockUntil: null }, { payLockUntil: { lt: new Date() } }] },
        data: { payLockUntil: lease },
      });
      if (got.count === 1) return lease;
      await new Promise((r) => setTimeout(r, 250 + Math.random() * 250));
    }
    return null;
  }

  // Runs while holding the booking's lease
  private async createLocked(booking: BookingIn, amountPence: number, description: string): Promise<CheckoutResult> {
    // 1. Anything already paid at SumUp is counted first
    await this.syncBooking(booking.id);
    const fresh = await this.db.booking.findUniqueOrThrow({ where: { id: booking.id }, select: { amountPaidPence: true } });
    if (fresh.amountPaidPence !== booking.amountPaidPence) return { kind: "done", url: this.resultUrl(booking.ref) };

    // 2. Re-use the open page for the same amount, close any other open page
    const open = await this.db.payment.findMany({ where: { bookingId: booking.id, method: "SUMUP", status: { in: OPEN }, counted: false } });
    const now = Date.now();
    const reuse = open.find(
      (p) => p.status === "PENDING" && p.amountPence === amountPence && p.hostedUrl && p.validUntil && p.validUntil.getTime() - now > REUSE_MARGIN_MS
    );
    for (const p of open) {
      if (p === reuse) continue;
      if (!p.checkoutId) return { kind: "busy", url: this.resultUrl(booking.ref) }; // SumUp has not answered about it yet
      const r = await this.sumup("DELETE", `/checkouts/${encodeURIComponent(p.checkoutId)}`);
      if (r.ok) {
        await this.mark(p.id, "CANCELLED", "Closed because a new payment page was opened");
        continue;
      }
      // Could not close it: it may have just been paid
      const after = await this.check(p);
      if (after === "PAID") return { kind: "done", url: this.resultUrl(booking.ref) };
      if (after === "PENDING" || after === "CREATING") return { kind: "busy", url: this.resultUrl(booking.ref) };
    }
    if (reuse) return { kind: "pay", url: reuse.hostedUrl };

    // 3. A new page. The row is saved first, so the page can always be found again.
    const base = this.siteUrl();
    const reference = `${booking.ref}-${now.toString(36)}${randomBytes(3).toString("hex")}`.toUpperCase();
    const validUntil = new Date(now + PAGE_MINUTES * 60 * 1000);
    const row = await this.db.payment.create({ data: { bookingId: booking.id, reference, amountPence, validUntil, status: "CREATING" } });

    let r: { ok: boolean; status: number; data: unknown };
    try {
      r = await this.sumup("POST", "/checkouts", {
        checkout_reference: reference,
        amount: Number((amountPence / 100).toFixed(2)),
        currency: "GBP",
        merchant_code: process.env.SUMUP_MERCHANT_CODE,
        description: `${description} (${booking.ref})`.slice(0, 250),
        valid_until: validUntil.toISOString(),
        // The button on SumUp's success page brings the candidate back here
        redirect_url: this.resultUrl(booking.ref),
        // SumUp tells the website about the payment here, even if the candidate never comes back
        ...(/^https:\/\//.test(base) ? { return_url: `${base}/api/sumup` } : {}),
        hosted_checkout: { enabled: true },
      });
    } catch (e) {
      // No answer: the page may or may not exist. The row stays CREATING and is looked up by reference later.
      await this.db.payment.update({ where: { id: row.id }, data: { note: "No answer from SumUp when creating" } });
      throw e;
    }
    const c = r.data as SumUpCheckout;
    if (!r.ok || !c.id || !c.hosted_checkout_url) {
      const why = c.message ?? c.error_code ?? "no payment page returned";
      this.log.warn(`Could not create a SumUp payment (${r.status}): ${why}`);
      await this.mark(row.id, "FAILED", `SumUp refused: ${why}`.slice(0, 500));
      throw new SumUpDown(why);
    }
    await this.db.payment.update({ where: { id: row.id }, data: { checkoutId: c.id, hostedUrl: c.hosted_checkout_url, status: "PENDING" } });
    return { kind: "pay", url: c.hosted_checkout_url };
  }
}
