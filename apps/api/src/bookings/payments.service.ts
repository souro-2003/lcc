import { Injectable } from "@nestjs/common";
import Stripe from "stripe";
import { PrismaService } from "../prisma.service";
import { BookingMail } from "../mail/booking-mail";

@Injectable()
export class PaymentsService {
  private client: Stripe | null = null;

  constructor(
    private readonly db: PrismaService,
    private readonly mail: BookingMail
  ) {}

  stripe() {
    if (!process.env.STRIPE_SECRET_KEY) return null;
    if (!this.client) this.client = new Stripe(process.env.STRIPE_SECRET_KEY);
    return this.client;
  }

  siteUrl() {
    return (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  }

  // Creates a Stripe Checkout page for the amount and returns the address to send the candidate to.
  // Without a Stripe key the booking simply stays unpaid so the team can follow up.
  async createCheckout(booking: { id: string; ref: string; email: string }, amountPence: number, description: string) {
    const base = this.siteUrl();
    const stripe = this.stripe();
    if (!stripe) return `${base}/booking/result?ref=${booking.ref}&state=offline`;

    const session = await stripe.checkout.sessions.create({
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

    await this.db.booking.update({ where: { id: booking.id }, data: { stripeSessionId: session.id } });
    return session.url as string;
  }

  // Adds money to a booking and works out the new status. Used by Stripe and by the admin panel.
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

  // Safe to call more than once for the same Stripe session: the payment is only counted one time.
  async confirmSession(sessionId: string) {
    const stripe = this.stripe();
    if (!stripe) return;
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const bookingId = session.metadata?.bookingId;
    if (session.payment_status !== "paid" || !bookingId) return;

    const claimed = await this.db.booking.updateMany({
      where: { id: bookingId, stripeSessionId: sessionId, NOT: { paidSessionId: sessionId } },
      data: { paidSessionId: sessionId },
    });
    if (claimed.count === 1) await this.applyPayment(bookingId, session.amount_total ?? 0);
  }
}
