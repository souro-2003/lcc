import { BadRequestException, Body, Controller, Get, Headers, HttpCode, Param, Post, Query, Req } from "@nestjs/common";
import type { RawBodyRequest } from "@nestjs/common";
import type { Request } from "express";
import { BookingsService } from "./bookings.service";
import { PaymentsService } from "./payments.service";

// Routes used by the public booking form. No login needed.
@Controller()
export class BookingsController {
  constructor(
    private readonly bookings: BookingsService,
    private readonly payments: PaymentsService
  ) {}

  @Post("bookings/lead")
  @HttpCode(200)
  lead(@Body() body: Record<string, unknown>) {
    return this.bookings.saveLead(body ?? {});
  }

  @Post("bookings/coupon")
  @HttpCode(200)
  coupon(@Body() body: { code?: string }) {
    return this.bookings.checkCoupon(body?.code);
  }

  @Post("bookings/checkout")
  @HttpCode(200)
  checkout(@Body() body: Record<string, unknown>) {
    return this.bookings.startCheckout(body ?? {});
  }

  @Get("bookings/resume/:id")
  resume(@Param("id") id: string, @Query("courseId") courseId: string) {
    return this.bookings.resume(id, courseId ?? "");
  }

  @Get("bookings/result")
  result(@Query("ref") ref: string, @Query("session_id") sessionId?: string) {
    return this.bookings.result(ref ?? "", sessionId);
  }

  @Get("bookings/balance/:id")
  balance(@Param("id") id: string) {
    return this.bookings.balance(id);
  }

  @Post("bookings/balance/:id/pay")
  @HttpCode(200)
  payBalance(@Param("id") id: string) {
    return this.bookings.payBalance(id);
  }

  // Stripe calls this address after a payment, so the booking is marked paid
  // even if the candidate closes the browser before returning to the site.
  @Post("stripe/webhook")
  @HttpCode(200)
  async webhook(@Req() req: RawBodyRequest<Request>, @Headers("stripe-signature") signature: string) {
    const stripe = this.payments.stripe();
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!stripe || !secret || !req.rawBody) throw new BadRequestException("Stripe is not set up");
    try {
      const event = stripe.webhooks.constructEvent(req.rawBody, signature ?? "", secret);
      if (event.type === "checkout.session.completed") {
        await this.payments.confirmSession(event.data.object.id);
      }
      return { received: true };
    } catch {
      throw new BadRequestException("Invalid request");
    }
  }
}
