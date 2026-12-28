import { Body, Controller, Get, Headers, HttpCode, HttpException, Param, Post, Query } from "@nestjs/common";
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
  result(@Query("ref") ref: string) {
    return this.bookings.result(ref ?? "");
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

  // SumUp's notice that a payment changed. The notice only holds the checkout id, so the
  // payment is always checked with SumUp itself before the booking is marked paid.
  @Post("payments/sumup/notify")
  @HttpCode(200)
  // If the check fails (SumUp or the database not answering) the answer is an error, so SumUp
  // sends the notice again later (after 1 minute, 5 minutes, 20 minutes and 2 hours).
  async sumupNotify(@Body() body: { id?: string; event_type?: string; payload?: { checkout_id?: string } }) {
    const id = String(body?.payload?.checkout_id ?? body?.id ?? "").slice(0, 100);
    if (id) {
      try {
        await this.payments.confirmCheckout(id);
      } catch {
        throw new HttpException({ retry: true }, 503);
      }
    }
    return {};
  }

  // Safety net for lost notices: checks unfinished payments with SumUp.
  // Can be called by a scheduler with the header  Authorization: Bearer <CRON_SECRET>
  @Get("payments/sumup/reconcile")
  async reconcile(@Headers("authorization") auth?: string) {
    const secret = process.env.CRON_SECRET;
    if (!secret || auth !== `Bearer ${secret}`) throw new HttpException("Not allowed", 401);
    return this.payments.reconcile(50);
  }
}
