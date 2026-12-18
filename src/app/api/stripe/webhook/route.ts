import { NextResponse } from "next/server";
import { confirmStripeSession, stripe } from "@/lib/payments";

// Stripe calls this address after a payment, so the booking is marked paid
// even if the candidate closes the browser before returning to the site.
export async function POST(req: Request) {
  const s = stripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secret) return NextResponse.json({ error: "Stripe is not set up" }, { status: 400 });

  const body = await req.text();
  const signature = req.headers.get("stripe-signature") ?? "";
  try {
    const event = s.webhooks.constructEvent(body, signature, secret);
    if (event.type === "checkout.session.completed") {
      await confirmStripeSession(event.data.object.id);
    }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
