import { DATE_SEP } from "../dates";
import { pingIndexNow } from "../indexnow";
import { Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma.service";
import { PaymentsService } from "../bookings/payments.service";
import { MediaService } from "../media/media.service";
import { clean, DEFAULT_SETTINGS, isOn, slugify, toInt, toPence, ukEndOfDay } from "../util";

type Body = Record<string, unknown>;

@Injectable()
export class AdminService {
  constructor(
    private readonly db: PrismaService,
    private readonly payments: PaymentsService,
    private readonly media: MediaService
  ) {}

  // Checks unfinished SumUp payments, but never makes an admin page wait more than a few seconds
  private async catchUp(bookingId?: string) {
    const job = (bookingId ? this.payments.syncBooking(bookingId) : this.payments.reconcile(15)).catch(() => undefined);
    await Promise.race([job, new Promise((r) => setTimeout(r, 6000))]);
  }

  // Dashboard

  async dashboard() {
    await this.catchUp();
    const [unpaid, partial, paid, money, courses, followUp] = await Promise.all([
      this.db.booking.count({ where: { status: { in: ["LEAD", "UNPAID"] } } }),
      this.db.booking.count({ where: { status: "PARTIAL" } }),
      this.db.booking.count({ where: { status: "PAID" } }),
      this.db.booking.aggregate({ _sum: { amountPaidPence: true }, where: { status: { not: "CANCELLED" } } }),
      this.db.course.count({ where: { isActive: true } }),
      this.db.booking.findMany({
        where: { status: { in: ["LEAD", "UNPAID"] }, contacted: false },
        include: { course: { select: { title: true, slug: true } } },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);
    return { unpaid, partial, paid, moneyPence: money._sum.amountPaidPence ?? 0, courses, followUp };
  }

  // Bookings

  // Booking list with the admin's filters: status, course, way of learning, payment choice,
  // followed up or not, booked between two dates (UK days) and a search box
  bookings(f: BookingFilters = {}) {
    const where: Prisma.BookingWhereInput = {};
    const filter = f.filter;
    if (filter === "unpaid") where.status = { in: ["LEAD", "UNPAID"] };
    if (filter === "lead") where.status = "LEAD";
    if (filter === "partial") where.status = "PARTIAL";
    if (filter === "paid") where.status = "PAID";
    if (filter === "cancelled") where.status = "CANCELLED";
    if (f.course) where.courseId = String(f.course);
    if (f.date) where.preferredDate = { contains: String(f.date) };
    if (f.type && ["CLASSROOM", "ONLINE", "SELF_PACED"].includes(f.type)) where.course = { type: f.type as "CLASSROOM" | "ONLINE" | "SELF_PACED" };
    if (f.pay === "FULL" || f.pay === "PARTIAL") where.payOption = f.pay;
    if (f.contacted === "yes") where.contacted = true;
    if (f.contacted === "no") where.contacted = false;
    const day = /^\d{4}-\d{2}-\d{2}$/;
    const created: Prisma.DateTimeFilter = {};
    if (f.from && day.test(f.from)) created.gte = new Date(ukEndOfDay(f.from).getTime() - 24 * 60 * 60 * 1000 + 1);
    if (f.to && day.test(f.to)) created.lte = ukEndOfDay(f.to);
    if (created.gte || created.lte) where.createdAt = created;
    const term = (f.q ?? "").trim();
    if (term) {
      where.OR = [
        { email: { contains: term, mode: "insensitive" } },
        { firstName: { contains: term, mode: "insensitive" } },
        { lastName: { contains: term, mode: "insensitive" } },
        { phone: { contains: term } },
        { ref: { contains: term, mode: "insensitive" } },
      ];
    }
    return this.db.booking.findMany({
      where,
      include: { course: { select: { title: true, slug: true, type: true, location: true, duration: true } } },
      orderBy: { createdAt: "desc" },
      take: 2000,
    });
  }

  async booking(id: string) {
    await this.catchUp(id);
    return this.db.booking.findUnique({
      where: { id },
      include: {
        course: { select: { title: true, slug: true, type: true, location: true, duration: true, formType: true, pricePence: true } },
        payments: { orderBy: { createdAt: "desc" }, select: { id: true, method: true, status: true, amountPence: true, paidPence: true, checkoutId: true, transactionCode: true, note: true, createdAt: true, paidAt: true } },
      },
    });
  }

  async updateBooking(id: string, body: Body) {
    await this.db.booking.update({
      where: { id },
      data: { adminNotes: clean(body.adminNotes, 5000), contacted: isOn(body.contacted) },
    });
    return { ok: true };
  }

  // For money taken by phone, bank transfer or cash.
  async recordPayment(id: string, body: Body) {
    const amount = toPence(body.amount);
    if (amount > 0) await this.payments.recordManual(id, amount, clean(body.note, 200) || "Recorded by the team", clean(body.token, 60));
    return { ok: true };
  }

  // Asks SumUp about this booking's unfinished payments now
  async syncPayments(id: string) {
    try {
      await this.payments.syncBooking(id);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: `SumUp could not be checked: ${(e as Error).message}` };
    }
  }

  async cancelBooking(id: string) {
    await this.db.booking.update({ where: { id }, data: { status: "CANCELLED" } });
    return { ok: true };
  }

  async deleteBooking(id: string) {
    await this.db.$transaction([
      this.db.bookingDocument.deleteMany({ where: { bookingId: id } }),
      this.db.payment.deleteMany({ where: { bookingId: id } }),
      this.db.booking.deleteMany({ where: { id } }),
    ]);
    return { ok: true };
  }

  // Courses

  async courses() {
    const [list, paid] = await Promise.all([
      this.db.course.findMany({
        orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
        include: { _count: { select: { bookings: true } } },
      }),
      // Bookings with money taken, so the admin is warned before deleting them
      this.db.booking.groupBy({ by: ["courseId"], where: { amountPaidPence: { gt: 0 } }, _count: { _all: true } }),
    ]);
    const paidBy = new Map(paid.map((p) => [p.courseId, p._count._all]));
    return list.map((c) => ({ ...c, paidBookings: paidBy.get(c.id) ?? 0 }));
  }

  // The course, with how many candidates picked each date (by the date's wording)
  async course(id: string) {
    const c = await this.db.course.findUnique({ where: { id } });
    if (!c) return null;
    const rows = await this.db.booking.groupBy({
      by: ["preferredDate", "status"],
      where: { courseId: id, preferredDate: { not: "" }, status: { in: ["UNPAID", "PARTIAL", "PAID"] } },
      _count: { _all: true },
    });
    const dateCounts: Record<string, { paid: number; unpaid: number }> = {};
    for (const r of rows) {
      // A booking can hold several dates
      for (const label of r.preferredDate.split(DATE_SEP)) {
        const d = (dateCounts[label] ??= { paid: 0, unpaid: 0 });
        if (r.status === "UNPAID") d.unpaid += r._count._all;
        else d.paid += r._count._all;
      }
    }
    return { ...c, dateCounts };
  }

  async saveCourse(body: Body) {
    const id = clean(body.id);
    const title = clean(body.title, 150);
    if (!title) return { ok: false, error: "title" };

    let slug = slugify(clean(body.slug) || title) || "course";
    const clash = await this.db.course.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
    if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

    const type = clean(body.type);
    const category = clean(body.category);
    const data = {
      title,
      slug,
      type: (["CLASSROOM", "ONLINE", "SELF_PACED"].includes(type) ? type : "CLASSROOM") as
        | "CLASSROOM"
        | "ONLINE"
        | "SELF_PACED",
      category: ["CITB", "CSCS", "NVQ", "FIRST_AID", "OTHER"].includes(category) ? category : "OTHER",
      summary: clean(body.summary, 300),
      description: clean(body.description, 20000),
      seoTitle: clean(body.seoTitle, 80),
      seoDescription: clean(body.seoDescription, 200),
      formType: clean(body.formType) === "HSE" ? "HSE" : "STANDARD",
      dateMode: ["ONE", "MANY", "ALL"].includes(clean(body.dateMode)) ? clean(body.dateMode) : "ONE",
      trainingPence: toPence(body.trainingFee),
      // Normal price, plus an optional lower offer price. The offer is what the candidate pays.
      ...offerPrices(toPence(body.price), toPence(body.offerPrice)),
      allowPartial: isOn(body.allowPartial),
      depositPence: toPence(body.deposit),
      duration: clean(body.duration, 100),
      location: clean(body.location, 150),
      dates: clean(body.dates, 3000),
      details: clean(body.details, 5000),
      faqs: clean(body.faqs, 8000),
      imageUrl: clean(body.imageUrl, 500),
      isActive: isOn(body.isActive),
      sortOrder: toInt(body.sortOrder),
    };

    const before = id ? await this.db.course.findUnique({ where: { id } }) : null;
    if (id) await this.db.course.update({ where: { id }, data });
    else await this.db.course.create({ data });
    // A replaced or removed banner is deleted from the database
    if (before) await this.media.release([before.imageUrl, before.description, before.details]);
    if (data.isActive) pingIndexNow([`/book/${slug}`, "/courses"]);
    return { ok: true };
  }

  // mode "hide": take it off the website and keep everything.
  // mode "delete": delete it. A course with bookings is only deleted together with its bookings
  // (their payments and uploaded documents too) when withBookings is set.
  async deleteCourse(id: string, mode = "delete", withBookings = false) {
    const before = await this.db.course.findUnique({ where: { id } });
    if (!before) return { ok: true };
    if (mode === "hide") {
      await this.db.course.update({ where: { id }, data: { isActive: false } });
      return { ok: true, hidden: true };
    }
    const used = await this.db.booking.count({ where: { courseId: id } });
    if (used > 0 && !withBookings) return { ok: false, error: `This course has ${used} booking${used === 1 ? "" : "s"}.` };
    await this.db.$transaction([
      this.db.bookingDocument.deleteMany({ where: { bookingId: { in: (await this.db.booking.findMany({ where: { courseId: id }, select: { id: true } })).map((b) => b.id) } } }),
      this.db.payment.deleteMany({ where: { booking: { courseId: id } } }),
      this.db.booking.deleteMany({ where: { courseId: id } }),
      this.db.course.deleteMany({ where: { id } }),
    ]);
    await this.media.release([before.imageUrl, before.description, before.details]);
    return { ok: true };
  }

  // CSCS card types shown on the Apply CSCS Card page

  cards() {
    return this.db.cscsCard.findMany({ orderBy: [{ sortOrder: "asc" }, { title: "asc" }] });
  }

  card(id: string) {
    return this.db.cscsCard.findUnique({ where: { id } });
  }

  async saveCard(body: Body) {
    const id = clean(body.id);
    const title = clean(body.title, 150);
    if (!title) return { ok: false, error: "title" };
    let slug = slugify(clean(body.slug) || title) || "card";
    const clash = await this.db.cscsCard.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
    if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    const colour = clean(body.colour, 7);
    const data = {
      title,
      slug,
      cardGroup: clean(body.cardGroup, 100),
      colour: /^#[0-9a-fA-F]{6}$/.test(colour) ? colour : "#00a651",
      bandLabel: clean(body.bandLabel, 80),
      validity: clean(body.validity, 150),
      summary: clean(body.summary, 300),
      body: clean(body.body, 20000),
      requirements: clean(body.requirements, 2000),
      applyCourseSlug: clean(body.applyCourseSlug, 100),
      isActive: isOn(body.isActive),
      sortOrder: toInt(body.sortOrder),
    };
    const before = id ? await this.db.cscsCard.findUnique({ where: { id } }) : null;
    if (id) await this.db.cscsCard.update({ where: { id }, data });
    else await this.db.cscsCard.create({ data });
    if (before) await this.media.release([before.body, before.summary, before.requirements]);
    if (data.isActive) pingIndexNow([`/cscs-cards/${slug}`, "/cscs-cards"]);
    return { ok: true };
  }

  async deleteCard(id: string) {
    const before = await this.db.cscsCard.findUnique({ where: { id } });
    await this.db.cscsCard.deleteMany({ where: { id } });
    if (before) await this.media.release([before.body, before.summary, before.requirements]);
    return { ok: true };
  }

  // Coupons

  coupons() {
    return this.db.coupon.findMany({ orderBy: { createdAt: "desc" } });
  }

  async saveCoupon(body: Body) {
    const code = clean(body.code, 40).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const type = clean(body.type) === "FIXED" ? "FIXED" : "PERCENT";
    const value = type === "FIXED" ? toPence(body.value) : Math.min(100, toInt(body.value));
    if (!code || value <= 0) return { ok: false, error: "value" };
    const id = clean(body.id);
    const expires = clean(body.expiresAt);
    const data = {
      type: type as "FIXED" | "PERCENT",
      value,
      maxUses: toInt(body.maxUses),
      expiresAt: /^\d{4}-\d{2}-\d{2}$/.test(expires) ? ukEndOfDay(expires) : null,
      isActive: id ? isOn(body.isActive) : true,
      showInHeader: isOn(body.showInHeader),
    };
    const clash = await this.db.coupon.findUnique({ where: { code } });
    if (id) {
      // Editing: the code can be changed, but not to one another coupon already uses
      if (clash && clash.id !== id) return { ok: false, error: "taken" };
      await this.db.coupon.update({ where: { id }, data: { code, ...data } });
    } else {
      if (clash) return { ok: false, error: "taken" };
      await this.db.coupon.create({ data: { code, ...data } });
    }
    return { ok: true };
  }

  async toggleCoupon(id: string) {
    const coupon = await this.db.coupon.findUnique({ where: { id } });
    if (coupon) await this.db.coupon.update({ where: { id }, data: { isActive: !coupon.isActive } });
    return { ok: true };
  }

  async deleteCoupon(id: string) {
    await this.db.coupon.deleteMany({ where: { id } });
    return { ok: true };
  }

  // Pages: terms, refund policy and any other text page

  pages() {
    return this.db.contentPage.findMany({ orderBy: { title: "asc" } });
  }

  page(id: string) {
    return this.db.contentPage.findUnique({ where: { id } });
  }

  async savePage(body: Body) {
    const id = clean(body.id);
    const title = clean(body.title, 150);
    if (!title) return { ok: false, error: "title" };
    let slug = slugify(clean(body.slug) || title) || "page";
    const clash = await this.db.contentPage.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
    if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    const data = {
      title,
      slug,
      body: clean(body.body, 100000),
      showInFooter: isOn(body.showInFooter),
      showAtBooking: isOn(body.showAtBooking),
    };
    const before = id ? await this.db.contentPage.findUnique({ where: { id } }) : null;
    if (id) await this.db.contentPage.update({ where: { id }, data });
    else await this.db.contentPage.create({ data });
    if (before) await this.media.release([before.body]);
    return { ok: true };
  }

  async deletePage(id: string) {
    const before = await this.db.contentPage.findUnique({ where: { id } });
    await this.db.contentPage.deleteMany({ where: { id } });
    if (before) await this.media.release([before.body]);
    return { ok: true };
  }

  // Settings

  async saveSettings(body: Body) {
    const before = await this.db.setting.findMany({ select: { value: true } });
    await this.db.$transaction(
      Object.keys(DEFAULT_SETTINGS).map((key) => {
        const value = clean(body[key], 10000);
        return this.db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
      })
    );
    // A replaced hero photo, tile photo or partner logo is deleted from the database
    await this.media.release(before.map((r) => r.value));
    return { ok: true };
  }

  // Home banner slides

  slides() {
    return this.db.heroSlide.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  }

  slide(id: string) {
    return this.db.heroSlide.findUnique({ where: { id } });
  }

  async saveSlide(body: Body) {
    const id = clean(body.id);
    const title = clean(body.title, 150);
    if (!title) return { ok: false, error: "title" };
    const link = clean(body.buttonLink, 300);
    const data = {
      kicker: clean(body.kicker, 80),
      title,
      text: clean(body.text, 300),
      buttonText: clean(body.buttonText, 60),
      buttonLink: link.startsWith("/") || /^https?:\/\//.test(link) ? link : link ? `/${link}` : "",
      image: clean(body.image, 500),
      showQuickButtons: isOn(body.showQuickButtons),
      isActive: isOn(body.isActive),
      sortOrder: toInt(body.sortOrder),
    };
    const before = id ? await this.db.heroSlide.findUnique({ where: { id } }) : null;
    if (id) await this.db.heroSlide.update({ where: { id }, data });
    else await this.db.heroSlide.create({ data });
    // A replaced banner picture is deleted from the database
    if (before) await this.media.release([before.image]);
    return { ok: true };
  }

  async deleteSlide(id: string) {
    const before = await this.db.heroSlide.findUnique({ where: { id } });
    await this.db.heroSlide.deleteMany({ where: { id } });
    if (before) await this.media.release([before.image]);
    return { ok: true };
  }
}

// An offer price only counts when it is above zero and below the normal price
function offerPrices(normal: number, offer: number) {
  return offer > 0 && offer < normal ? { pricePence: offer, wasPricePence: normal } : { pricePence: normal, wasPricePence: 0 };
}

export type BookingFilters = {
  filter?: string;
  course?: string;
  type?: string;
  pay?: string;
  contacted?: string;
  from?: string;
  to?: string;
  q?: string;
  date?: string;
};
