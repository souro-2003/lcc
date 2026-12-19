import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { AdminGuard } from "../auth/admin.guard";
import { SspService, type SspFilters } from "./ssp.service";

// SSP Registration form: public form plus the admin list
@Controller()
export class SspController {
  constructor(private readonly ssp: SspService) {}

  @Get("public/ssp/courses")
  courses() {
    return this.ssp.courses();
  }

  @Post("public/ssp")
  @HttpCode(200)
  register(@Body() body: Record<string, unknown>) {
    return this.ssp.register(body ?? {});
  }

  @UseGuards(AdminGuard)
  @Get("admin/ssp")
  list(@Query() query: SspFilters) {
    return this.ssp.list(query ?? {});
  }

  @UseGuards(AdminGuard)
  @Get("admin/ssp/:id")
  one(@Param("id") id: string) {
    return this.ssp.one(id);
  }

  @UseGuards(AdminGuard)
  @Patch("admin/ssp/:id")
  update(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.ssp.update(id, body ?? {});
  }

  @UseGuards(AdminGuard)
  @Delete("admin/ssp/:id")
  remove(@Param("id") id: string) {
    return this.ssp.remove(id);
  }
}
