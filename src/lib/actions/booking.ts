"use server";

import { randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { quote, type PayOption } from "@/lib/pricing";
import { applyPayment, createCheckout } from "@/lib/payments";

const clean = (v: unknown, max = 120) => String(v ?? "").trim().slice(0, max);

function makeRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "LCC-" + Array.from(randomBytes(6), (b) => chars[b % chars.length]).join("");
}

async function findCoupon(code: string) {
  const coupon = await db.coupon.findUnique({ where: { code: code.toUpperCase() } });
  if (!coupon || !coupon.isActive) return null;
  if (coupon.expiresAt && coupon.expiresAt < new Date()) return null;
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) return null;
  return coupon;
}

type LeadInput = {
  bookingId?: string;
  courseId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

// Step 1. Saves the candidate as soon as they press Continue, so an unfinished booking
// still shows in the admin panel with an email and phone number.
export async function saveLead(input: LeadInput) {
  const data = {
    firstName: clean(input.firstName, 60),
    lastName: clean(input.lastName, 60),
    email: clean(input.email, 120).toLowerCase(),
    phone: clean(input.phone, 30),
  };
  const errors: Record<string, string> = {};
  if (!data.firstName) errors.firstName = "Please enter your first name";
  if (!data.lastName) errors.lastName = "Please enter your last name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = "Please enter a valid email address";
  if (data.phone.replace(/\D/g, "").length < 9) errors.phone = "Please enter a valid mobile number";
  if (Object.keys(errors).length) return { ok: false, errors };

  const course = await db.course.findFirst({ where: { id: clean(input.courseId), isActive: true } });
  if (!course) return { ok: false, errors: { form: "Sorry, this course is no longer available." } };

  if (input.bookingId) {
    const updated = await db.booking.updateMany({
      where: { id: clean(input.bookingId), courseId: course.id, status: { in: ["LEAD", "UNPAID"] } },
      data,
    });
    if (updated.count === 1) return { ok: true, bookingId: clean(input.bookingId) };
  }

  const booking = await db.booking.create({
    data: {
      ...data,
      ref: makeRef(),
      courseId: course.id,
      subtotalPence: course.pricePence,
      totalPence: course.pricePence,
    },
  });
  return { ok: true, bookingId: booking.id };
}

export async function checkCoupon(code: string) {
  const coupon = await findCoupon(clean(code, 40));
  if (!coupon) return { ok: false, message: "Sorry, that discount code is not valid." };
  return { ok: true, message: "Discount applied.", coupon: { code: coupon.code, type: coupon.type, value: coupon.value } };
}

type CheckoutInput = {
  bookingId: string;
  preferredDate: string;
  payOption: PayOption;
  couponCode: string;
  acceptedTerms: boolean;
  marketingOk: boolean;
};

// Step 2. Prices are always worked out again on the server, then the candidate goes to pay.
export async function startCheckout(input: CheckoutInput) {
  const booking = await db.booking.findUnique({ where: { id: clean(input.bookingId) }, include: { course: true } });
  if (!booking || !["LEAD", "UNPAID"].includes(booking.status)) {
    return { ok: false, error: "We could not find your booking. Please start again." };
  }
  if (!input.acceptedTerms) return { ok: false, error: "Please tick the box to accept the terms." };

  const code = clean(input.couponCode, 40);
  const coupon = code ? await findCoupon(code) : null;
  if (code && !coupon) return { ok: false, error: "Sorry, that discount code is not valid." };

  const q = quote(booking.course, coupon, input.payOption === "PARTIAL" ? "PARTIAL" : "FULL");

  await db.booking.update({
    where: { id: booking.id },
    data: {
      preferredDate: clean(input.preferredDate, 120),
      payOption: q.partial ? "PARTIAL" : "FULL",
      couponCode: coupon?.code ?? "",
      subtotalPence: q.subtotal,
      discountPence: q.discount,
      totalPence: q.total,
      status: "UNPAID",
      acceptedTerms: true,
      marketingOk: !!input.marketingOk,
    },
  });

  if (q.dueNow === 0) {
    await applyPayment(booking.id, 0);
    return { ok: true, url: `/booking/result?ref=${booking.ref}` };
  }

  const label = q.partial ? `${booking.course.title} (deposit)` : booking.course.title;
  const url = await createCheckout(booking, q.dueNow, label);
  return { ok: true, url };
}

// Used by the "pay the rest" page for part paid bookings.
export async function payBalance(formData: FormData) {
  const booking = await db.booking.findUnique({
    where: { id: clean(formData.get("bookingId")) },
    include: { course: true },
  });
  if (!booking || booking.status !== "PARTIAL") redirect("/");
  const due = booking.totalPence - booking.amountPaidPence;
  const url = await createCheckout(booking, due, `${booking.course.title} (balance)`);
  redirect(url);
}
