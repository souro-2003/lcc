import Stripe from "stripe";
import { headers } from "next/headers";
import { db } from "./db";

let client: Stripe | null = null;

export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

export async function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

// Creates a Stripe Checkout page for the amount and returns the address to send the candidate to.
// Without a Stripe key the booking simply stays unpaid so the team can follow up.
export async function createCheckout(
  booking: { id: string; ref: string; email: string },
  amountPence: number,
  description: string
) {
  const base = await siteUrl();
  const s = stripe();
  if (!s) return `${base}/booking/result?ref=${booking.ref}&state=offline`;

  const session = await s.checkout.sessions.create({
    mode: "payment",
    customer_email: booking.email,
    client_reference_id: booking.id,
    metadata: { bookingId: booking.id, ref: booking.ref },
    line_items: [
      {
        quantity: 1,
        price_data: { currency: "gbp", unit_amount: amountPence, product_data: { name: description } },
      },
    ],
    success_url: `${base}/booking/result?ref=${booking.ref}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/booking/result?ref=${booking.ref}&state=cancelled`,
  });

  await db.booking.update({ where: { id: booking.id }, data: { stripeSessionId: session.id } });
  return session.url as string;
}

// Adds money to a booking and works out the new status. Used by Stripe and by the admin panel.
export async function applyPayment(bookingId: string, amountPence: number) {
  const b = await db.booking.update({
    where: { id: bookingId },
    data: { amountPaidPence: { increment: amountPence } },
  });
  const firstPayment = b.amountPaidPence === amountPence;
  await db.booking.update({
    where: { id: bookingId },
    data: { status: b.amountPaidPence >= b.totalPence ? "PAID" : "PARTIAL" },
  });
  if (firstPayment && b.couponCode) {
    await db.coupon.updateMany({ where: { code: b.couponCode }, data: { usedCount: { increment: 1 } } });
  }
}

// Safe to call more than once for the same Stripe session: the payment is only counted one time.
export async function confirmStripeSession(sessionId: string) {
  const s = stripe();
  if (!s) return;
  const session = await s.checkout.sessions.retrieve(sessionId);
  const bookingId = session.metadata?.bookingId;
  if (session.payment_status !== "paid" || !bookingId) return;

  const claimed = await db.booking.updateMany({
    where: { id: bookingId, stripeSessionId: sessionId, NOT: { paidSessionId: sessionId } },
    data: { paidSessionId: sessionId },
  });
  if (claimed.count === 1) await applyPayment(bookingId, session.amount_total ?? 0);
}
