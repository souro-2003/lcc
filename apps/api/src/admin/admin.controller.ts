import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Patch, Post, Query, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { BookingMail } from "../mail/booking-mail";
import { AdminGuard } from "../auth/admin.guard";
import { AdminService, type BookingFilters } from "./admin.service";

type Body_ = Record<string, unknown>;

// Everything here needs an admin login.
@Controller("admin")
@UseGuards(AdminGuard)
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly mail: BookingMail
  ) {}

  @Get("dashboard")
  dashboard() {
    return this.admin.dashboard();
  }

  @Get("bookings")
  bookings(@Query() query: BookingFilters) {
    return this.admin.bookings(query ?? {});
  }

  @Get("bookings/:id")
  booking(@Param("id") id: string) {
    return this.admin.booking(id);
  }

  @Patch("bookings/:id")
  updateBooking(@Param("id") id: string, @Body() body: Body_) {
    return this.admin.updateBooking(id, body ?? {});
  }

  @Post("bookings/:id/sync")
  @HttpCode(200)
  syncPayments(@Param("id") id: string) {
    return this.admin.syncPayments(id);
  }

  @Post("bookings/:id/payment")
  @HttpCode(200)
  recordPayment(@Param("id") id: string, @Body() body: Body_) {
    return this.admin.recordPayment(id, body ?? {});
  }

  // Sends the booking form PDF to the candidate again
  @Post("bookings/:id/email")
  @HttpCode(200)
  emailBooking(@Param("id") id: string) {
    return this.mail.send(id, "resend");
  }

  // The same PDF the candidate gets by email
  @Get("bookings/:id/pdf")
  async bookingPdf(@Param("id") id: string, @Res() res: Response) {
    const out = await this.mail.pdfFor(id);
    if (!out) throw new NotFoundException();
    res.set({ "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="Booking ${out.ref}.pdf"`, "Cache-Control": "private, no-store" });
    res.send(out.pdf);
  }

  // The invoice the candidate gets by email
  @Get("bookings/:id/invoice")
  async bookingInvoice(@Param("id") id: string, @Res() res: Response) {
    const out = await this.mail.invoiceFor(id);
    if (!out) throw new NotFoundException();
    res.set({ "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="Invoice ${out.number}.pdf"`, "Cache-Control": "private, no-store" });
    res.send(out.pdf);
  }

  @Post("bookings/:id/cancel")
  @HttpCode(200)
  cancelBooking(@Param("id") id: string) {
    return this.admin.cancelBooking(id);
  }

  @Delete("bookings/:id")
  deleteBooking(@Param("id") id: string) {
    return this.admin.deleteBooking(id);
  }

  @Get("courses")
  courses() {
    return this.admin.courses();
  }

  @Get("courses/:id")
  course(@Param("id") id: string) {
    return this.admin.course(id);
  }

  @Post("courses")
  @HttpCode(200)
  saveCourse(@Body() body: Body_) {
    return this.admin.saveCourse(body ?? {});
  }

  @Delete("courses/:id")
  deleteCourse(@Param("id") id: string, @Query("mode") mode?: string, @Query("bookings") bookings?: string) {
    return this.admin.deleteCourse(id, mode === "hide" ? "hide" : "delete", bookings === "delete");
  }

  @Get("cards")
  cards() {
    return this.admin.cards();
  }

  @Get("cards/:id")
  card(@Param("id") id: string) {
    return this.admin.card(id);
  }

  @Post("cards")
  @HttpCode(200)
  saveCard(@Body() body: Body_) {
    return this.admin.saveCard(body ?? {});
  }

  @Delete("cards/:id")
  deleteCard(@Param("id") id: string) {
    return this.admin.deleteCard(id);
  }

  @Get("slides")
  slides() {
    return this.admin.slides();
  }

  @Get("slides/:id")
  slide(@Param("id") id: string) {
    return this.admin.slide(id);
  }

  @Post("slides")
  @HttpCode(200)
  saveSlide(@Body() body: Body_) {
    return this.admin.saveSlide(body ?? {});
  }

  @Delete("slides/:id")
  deleteSlide(@Param("id") id: string) {
    return this.admin.deleteSlide(id);
  }

  @Get("coupons")
  coupons() {
    return this.admin.coupons();
  }

  @Post("coupons")
  @HttpCode(200)
  saveCoupon(@Body() body: Body_) {
    return this.admin.saveCoupon(body ?? {});
  }

  @Post("coupons/:id/toggle")
  @HttpCode(200)
  toggleCoupon(@Param("id") id: string) {
    return this.admin.toggleCoupon(id);
  }

  @Delete("coupons/:id")
  deleteCoupon(@Param("id") id: string) {
    return this.admin.deleteCoupon(id);
  }

  @Get("pages")
  pages() {
    return this.admin.pages();
  }

  @Get("pages/:id")
  page(@Param("id") id: string) {
    return this.admin.page(id);
  }

  @Post("pages")
  @HttpCode(200)
  savePage(@Body() body: Body_) {
    return this.admin.savePage(body ?? {});
  }

  @Delete("pages/:id")
  deletePage(@Param("id") id: string) {
    return this.admin.deletePage(id);
  }

  @Post("settings")
  @HttpCode(200)
  saveSettings(@Body() body: Body_) {
    return this.admin.saveSettings(body ?? {});
  }
}
