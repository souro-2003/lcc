import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { AdminGuard } from "../auth/admin.guard";
import { AdminService } from "./admin.service";

type Body_ = Record<string, unknown>;

// Everything here needs an admin login.
@Controller("admin")
@UseGuards(AdminGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get("dashboard")
  dashboard() {
    return this.admin.dashboard();
  }

  @Get("bookings")
  bookings(@Query("filter") filter?: string, @Query("q") q?: string) {
    return this.admin.bookings(filter, q);
  }

  @Get("bookings/:id")
  booking(@Param("id") id: string) {
    return this.admin.booking(id);
  }

  @Patch("bookings/:id")
  updateBooking(@Param("id") id: string, @Body() body: Body_) {
    return this.admin.updateBooking(id, body ?? {});
  }

  @Post("bookings/:id/payment")
  @HttpCode(200)
  recordPayment(@Param("id") id: string, @Body() body: Body_) {
    return this.admin.recordPayment(id, body ?? {});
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
  deleteCourse(@Param("id") id: string) {
    return this.admin.deleteCourse(id);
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
