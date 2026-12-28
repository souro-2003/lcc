"use server";

import { redirect } from "next/navigation";
import { call } from "@/lib/api";
import type { PayOption } from "@/lib/pricing";

type LeadInput = {
  bookingId?: string;
  courseId: string;
  cardType?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  form?: Record<string, unknown>;
};

type LeadResult = { ok: boolean; bookingId?: string; trainingPence?: number; errors?: Record<string, string> };

// Step 1 of the form. Saved straight away so unfinished bookings show in the admin panel.
export async function saveLead(input: LeadInput) {
  return call<LeadResult>("/bookings/lead", "POST", input);
}

type CouponResult = {
  ok: boolean;
  message: string;
  coupon?: { code: string; type: "PERCENT" | "FIXED"; value: number };
};

export async function checkCoupon(code: string) {
  return call<CouponResult>("/bookings/coupon", "POST", { code });
}

type CheckoutInput = {
  bookingId: string;
  preferredDate: string;
  preferredDates?: string[];
  payOption: PayOption;
  couponCode: string;
  acceptedTerms: boolean;
  marketingOk: boolean;
};

// Step 2 of the form. Returns the address of the payment page.
export async function startCheckout(input: CheckoutInput) {
  return call<{ ok: boolean; url?: string; error?: string }>("/bookings/checkout", "POST", input);
}

export async function getResume(bookingId: string, courseId: string) {
  return call<{ bookingId: string; firstName: string; trainingPence?: number } | null>(
    `/bookings/resume/${encodeURIComponent(bookingId)}?courseId=${encodeURIComponent(courseId)}`
  );
}

// Used by the "pay the rest" page for part paid bookings.
export async function payBalance(formData: FormData) {
  const id = String(formData.get("bookingId") ?? "");
  const res = await call<{ url: string }>(`/bookings/balance/${encodeURIComponent(id)}/pay`, "POST");
  redirect(res.url);
}

// A candidate document for the HS&E Test form, already shrunk to a picture in the browser
export async function uploadBookingDoc(form: FormData): Promise<{ ok: boolean; id?: string; error?: string }> {
  const api = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");
  try {
    const res = await fetch(`${api}/public/booking-docs`, { method: "POST", body: form, cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    return res.ok && data.id ? { ok: true, id: data.id } : { ok: false, error: data.message ?? "Upload failed. Please try again." };
  } catch {
    return { ok: false, error: "Upload failed. Please try again." };
  }
}
