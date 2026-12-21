import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma.service";
import { BookingMail } from "../mail/booking-mail";

// Card payments through SumUp's hosted payment page.
// Needs SUMUP_API_KEY (secret) and SUMUP_MERCHANT_CODE in the API's settings.
// The SumUp checkout id is kept in the booking's stripeSessionId column (the column name is from
// the earlier Stripe set-up), and paidSessionId records which checkout has already been counted.

const API = process.env.SUMUP_API_BASE || "https://api.sumup.com/v0.1";

type SumUpCheckout = { id: string; status?: string; amount?: number; currency?: string; hosted_checkout_url?: string; checkout_reference?: string };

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

  private headers() {
    return { Authorization: `Bearer ${process.env.SUMUP_API_KEY}`, "Content-Type": "application/json" };
  }

  // Creates a SumUp payment page for the amount and returns the address to send the candidate to.
  // Without SumUp settings, or if SumUp does not answer, the booking stays unpaid so the team can follow up.
  async createCheckout(booking: { id: string; ref: string; email: string }, amountPence: number, description: string) {
    const base = this.siteUrl();
    const offline = `${base}/booking/result?ref=${booking.ref}&state=offline`;
    if (!this.ready()) return offline;

    try {
      const res = await fetch(`${API}/checkouts`, {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({
          // A new reference for every attempt, so a candidate can try again after a failed card
          checkout_reference: `${booking.ref}-${Date.now().toString(36)}`,
          amount: Number((amountPence / 100).toFixed(2)),
          currency: "GBP",
          merchant_code: process.env.SUMUP_MERCHANT_CODE,
          description: `${description} (${booking.ref})`.slice(0, 250),
          // The button on SumUp's success page brings the candidate back here
          redirect_url: `${base}/booking/result?ref=${booking.ref}`,
          // SumUp tells the website about the payment here, even if the candidate never comes back
          ...(/^https:\/\//.test(base) ? { return_url: `${base}/api/sumup` } : {}),
          hosted_checkout: { enabled: true },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as SumUpCheckout & { message?: string; error_code?: string };
      if (!res.ok || !data.id || !data.hosted_checkout_url) {
        this.log.warn(`Could not create a SumUp payment (${res.status}): ${data.message ?? data.error_code ?? "no payment page returned"}`);
        return offline;
      }
      await this.db.booking.update({ where: { id: booking.id }, data: { stripeSessionId: data.id } });
      return data.hosted_checkout_url;
    } catch (e) {
      this.log.warn(`SumUp did not answer: ${(e as Error).message}`);
      return offline;
    }
  }

  // Adds money to a booking and works out the new status. Used by SumUp and by the admin panel.
  async applyPayment(bookingId: string, amountPence: number) {
    const b = await this.db.booking.update({
      where: { id: bookingId },
      data: { amountPaidPence: { increment: amountPence } },
    });
    const firstPayment = b.amountPaidPence === amountPence;
    await this.db.booking.update({
      where: { id: bookingId },
      data: { status: b.amountPaidPence >= b.totalPence ? "PAID" : "PARTIAL" },
    });
    if (firstPayment && b.couponCode) {
      await this.db.coupon.updateMany({ where: { code: b.couponCode }, data: { usedCount: { increment: 1 } } });
    }
    // The candidate gets the booking form PDF: as the confirmation after the first payment,
    // and again with the new totals after each later payment
    await this.mail.send(bookingId, firstPayment ? "first" : "payment");
  }

  // Asks SumUp whether a checkout is paid and, if so, counts it once.
  // Safe to call many times (SumUp's notice, the candidate returning, a page refresh).
  async confirmCheckout(checkoutId: string) {
    if (!this.ready() || !checkoutId) return;
    const res = await fetch(`${API}/checkouts/${encodeURIComponent(checkoutId)}`, { headers: this.headers() });
    if (!res.ok) return;
    const c = (await res.json()) as SumUpCheckout;
    if (String(c.status).toUpperCase() !== "PAID" || (c.currency && c.currency !== "GBP")) return;

    const booking = await this.db.booking.findFirst({ where: { stripeSessionId: c.id }, select: { id: true } });
    if (!booking) return;
    const claimed = await this.db.booking.updateMany({
      where: { id: booking.id, stripeSessionId: c.id, NOT: { paidSessionId: c.id } },
      data: { paidSessionId: c.id },
    });
    if (claimed.count === 1) await this.applyPayment(booking.id, Math.round((c.amount ?? 0) * 100));
  }

  // When the candidate comes back: checks the booking's latest SumUp checkout
  async confirmForBooking(ref: string) {
    const b = await this.db.booking.findUnique({ where: { ref }, select: { stripeSessionId: true, paidSessionId: true } });
    if (b?.stripeSessionId && b.stripeSessionId !== b.paidSessionId) await this.confirmCheckout(b.stripeSessionId);
  }
}
