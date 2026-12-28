import { Injectable } from "@nestjs/common";
import { randomBytes } from "crypto";
import { PrismaService } from "../prisma.service";
import { PaymentsService } from "./payments.service";
import { clean, quote } from "../util";
import { readHse } from "./hse";
import { BookingMail } from "../mail/booking-mail";
import { DATE_SEP, formatRow, upcoming } from "../dates";

const TIME_LABEL: Record<string, string> = { MORNING: "morning (8am to 12pm)", AFTERNOON: "afternoon (12pm to 4pm)", EVENING: "evening (4pm to 6:30pm)" };
const ukLong = (iso: string) =>
  iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" }) : "";

function makeRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "LCC-" + Array.from(randomBytes(6), (b) => chars[b % chars.length]).join("");
}

@Injectable()
export class BookingsService {
  constructor(
    private readonly db: PrismaService,
    private readonly payments: PaymentsService,
    private readonly mail: BookingMail
  ) {}

  private async findCoupon(code: string) {
    const coupon = await this.db.coupon.findUnique({ where: { code: code.toUpperCase() } });
    if (!coupon || !coupon.isActive) return null;
    if (coupon.expiresAt && coupon.expiresAt < new Date()) return null;
    if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) return null;
    return coupon;
  }

  // Step 1. Saves the candidate as soon as they press Continue, so an unfinished booking
  // still shows in the admin panel with an email and phone number.
  async saveLead(input: Record<string, unknown>) {
    const course = await this.db.course.findFirst({ where: { id: clean(input.courseId), isActive: true } });
    const hse = course?.formType === "HSE";
    const data = {
      firstName: clean(input.firstName, 60),
      lastName: clean(input.lastName, 60),
      email: clean(input.email, 120).toLowerCase(),
      phone: clean(input.phone, 30),
    };
    if (hse) {
      data.firstName = data.firstName.toUpperCase();
      data.lastName = data.lastName.toUpperCase();
    }
    const errors: Record<string, string> = {};
    if (!data.firstName) errors.firstName = "Please enter your first name";
    if (!data.lastName) errors.lastName = "Please enter your last name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = "Please enter a valid email address";
    if (data.phone.replace(/\D/g, "").length < 9) errors.phone = "Please enter a valid mobile number";
    const form = hse ? readHse(input) : null;
    if (form) Object.assign(errors, form.errors);
    const prevId = clean(input.bookingId);
    // Uploaded documents that are free, or already belong to this booking
    const docs = form?.documents.length
      ? await this.db.bookingDocument.findMany({
          where: { id: { in: form.documents }, bookingId: { in: prevId ? ["", prevId] : [""] } },
          select: { id: true, kind: true },
        })
      : [];
    if (form && !docs.some((d) => d.kind === "ID")) errors.documents = "Please upload a photo or scan of your ID";
    if (Object.keys(errors).length) return { ok: false, errors };

    if (!course) return { ok: false, errors: { form: "Sorry, this course is no longer available." } };

    // HS&E test: the training fee is added when the candidate needs the training
    const trainingPence = form && form.data.needTraining === "YES" ? course.trainingPence : 0;
    const extra = form
      ? {
          formData: form.data,
          trainingPence,
          preferredDate: `${ukLong(form.data.appointmentDate)}, ${TIME_LABEL[form.data.appointmentTime] ?? ""}`,
          marketingOk: form.data.citbContact === "YES",
          subtotalPence: course.pricePence + trainingPence,
          totalPence: course.pricePence + trainingPence,
        }
      : {};

    const bookingId = clean(input.bookingId);
    if (bookingId) {
      const updated = await this.db.booking.updateMany({
        where: { id: bookingId, courseId: course.id, status: { in: ["LEAD", "UNPAID"] } },
        data: { ...data, ...extra },
      });
      if (updated.count === 1) {
        if (form) await this.linkDocs(bookingId, docs.map((d) => d.id));
        return { ok: true, bookingId, trainingPence };
      }
    }

    // A new reference is tried if one is ever already taken
    let booking: { id: string } | null = null;
    for (let i = 0; !booking; i++) {
      try {
        booking = await this.db.booking.create({
          data: {
            ...data,
            cardType: clean(input.cardType, 150),
            ref: makeRef(),
            courseId: course.id,
            subtotalPence: course.pricePence,
            totalPence: course.pricePence,
            ...extra,
          },
        });
      } catch (e) {
        if (i >= 4 || (e as { code?: string }).code !== "P2002") throw e;
      }
    }
    if (form) await this.linkDocs(booking.id, docs.map((d) => d.id));
    return { ok: true, bookingId: booking.id, trainingPence };
  }

  // Documents removed on the form are deleted, the rest belong to the booking
  private async linkDocs(bookingId: string, ids: string[]) {
    await this.db.$transaction([
      this.db.bookingDocument.deleteMany({ where: { bookingId, id: { notIn: ids } } }),
      this.db.bookingDocument.updateMany({ where: { id: { in: ids }, bookingId: { in: ["", bookingId] } }, data: { bookingId } }),
    ]);
  }

  async checkCoupon(code: unknown) {
    const coupon = await this.findCoupon(clean(code, 40));
    if (!coupon) return { ok: false, message: "Sorry, that discount code is not valid." };
    return { ok: true, message: "Discount applied.", coupon: { code: coupon.code, type: coupon.type, value: coupon.value } };
  }

  // Step 2. Prices are always worked out again here, then the candidate goes to pay.
  async startCheckout(input: Record<string, unknown>) {
    const id = clean(input.bookingId);
    // Anything already paid at SumUp (another tab, a slow notice) is counted before anything else
    await this.payments.syncBooking(id).catch(() => undefined);
    const booking = await this.db.booking.findUnique({ where: { id }, include: { course: true } });
    if (booking && (booking.status === "PAID" || booking.status === "PARTIAL")) {
      return { ok: true, url: `/booking/result?ref=${booking.ref}` };
    }
    if (!booking || !["LEAD", "UNPAID"].includes(booking.status)) {
      return { ok: false, error: "We could not find your booking. Please start again." };
    }
    if (input.acceptedTerms !== true) return { ok: false, error: "Please tick the box to accept the terms." };

    const code = clean(input.couponCode, 40);
    const coupon = code ? await this.findCoupon(code) : null;
    if (code && !coupon) return { ok: false, error: "Sorry, that discount code is not valid." };

    const hse = booking.course.formType === "HSE";
    // The date must be one of the course's dates still to come
    const dates = hse ? [] : upcoming(booking.course.dates).map(formatRow);
    const mode = booking.course.dateMode;
    let chosenDate = "";
    if (dates.length && mode === "ALL") {
      // Every date is part of the course: nothing to choose
      chosenDate = dates.join(DATE_SEP);
    } else if (dates.length) {
      const picked = (Array.isArray(input.preferredDates) ? input.preferredDates : [input.preferredDate])
        .map((d) => clean(d, 200))
        .filter(Boolean);
      if (!picked.length) return { ok: false, error: mode === "MANY" ? "Please choose at least one course date." : "Please choose your course date." };
      if (mode !== "MANY" && picked.length > 1) return { ok: false, error: "Please choose one course date." };
      if (picked.some((d) => !dates.includes(d))) {
        return { ok: false, error: "Sorry, a date you chose is no longer available. Please refresh the page and choose again." };
      }
      // Saved in the order of the course's dates, each once
      chosenDate = dates.filter((d) => picked.includes(d)).join(DATE_SEP);
    }
    const priced = { ...booking.course, pricePence: booking.course.pricePence + (hse ? booking.trainingPence : 0) };
    const q = quote(priced, coupon, input.payOption === "PARTIAL" ? "PARTIAL" : "FULL");

    // Only while the booking is still unpaid, so a payment counted a moment ago is never overwritten
    const saved = await this.db.booking.updateMany({
      where: { id: booking.id, status: { in: ["LEAD", "UNPAID"] }, amountPaidPence: booking.amountPaidPence },
      data: {
        // The HS&E form already holds the test date and time
        ...(hse ? {} : { preferredDate: chosenDate }),
        payOption: q.partial ? "PARTIAL" : "FULL",
        couponCode: coupon?.code ?? "",
        subtotalPence: q.subtotal,
        discountPence: q.discount,
        totalPence: q.total,
        status: "UNPAID",
        acceptedTerms: true,
        ...(hse ? {} : { marketingOk: input.marketingOk === true }),
      },
    });
    if (saved.count !== 1) return { ok: true, url: `/booking/result?ref=${booking.ref}` };

    if (q.dueNow === 0) {
      await this.payments.confirmFree(booking.id);
      return { ok: true, url: `/booking/result?ref=${booking.ref}` };
    }

    const label = q.partial ? `${booking.course.title} (deposit)` : booking.course.title;
    const pay = await this.payments.createCheckout(booking, q.dueNow, label);
    // No online payment page (SumUp not set up or not answering): the booking is still received,
    // so the candidate gets the "booking received" email with the invoice and booking form, once.
    // Paid bookings get the "booking confirmed" email when the payment comes in.
    if (pay.kind === "offline" && !booking.emailedAt) {
      await this.mail.send(booking.id, "request").catch(() => undefined);
    }
    return { ok: true, url: pay.url };
  }

  // A link sent by the team lets a candidate carry on where they stopped.
  async resume(id: string, courseId: string) {
    const b = await this.db.booking.findFirst({
      where: { id, courseId, status: { in: ["LEAD", "UNPAID"] } },
    });
    return b ? { bookingId: b.id, firstName: b.firstName, trainingPence: b.trainingPence } : null;
  }

  private summary(b: {
    id: string;
    ref: string;
    firstName: string;
    status: string;
    preferredDate: string;
    totalPence: number;
    amountPaidPence: number;
    course: { title: string; slug: string };
  }) {
    return {
      id: b.id,
      ref: b.ref,
      firstName: b.firstName,
      status: b.status,
      preferredDate: b.preferredDate,
      totalPence: b.totalPence,
      amountPaidPence: b.amountPaidPence,
      course: { title: b.course.title, slug: b.course.slug },
    };
  }

  async result(ref: string) {
    if (!ref) return null;
    const found = await this.db.booking.findUnique({ where: { ref }, select: { id: true } });
    if (!found) return null;
    // The candidate is back from SumUp (or refreshed): ask SumUp straight away.
    // If SumUp cannot be reached, its notice and the regular checks still count the payment later.
    await this.payments.syncBooking(found.id).catch(() => undefined);
    const b = await this.db.booking.findUnique({ where: { ref }, include: { course: true } });
    if (!b) return null;
    return { ...this.summary(b), payment: await this.payments.latest(b.id) };
  }

  async balance(id: string) {
    const b = await this.db.booking.findUnique({ where: { id }, include: { course: true } });
    return b && b.status === "PARTIAL" ? this.summary(b) : null;
  }

  async payBalance(id: string) {
    await this.payments.syncBooking(id).catch(() => undefined);
    const b = await this.db.booking.findUnique({ where: { id }, include: { course: true } });
    if (!b) return { url: "/" };
    if (b.status !== "PARTIAL") return { url: `/booking/result?ref=${b.ref}` };
    const due = b.totalPence - b.amountPaidPence;
    if (due <= 0) return { url: `/booking/result?ref=${b.ref}` };
    return { url: (await this.payments.createCheckout(b, due, `${b.course.title} (balance)`)).url };
  }
}
