import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Patch, Post, Query, Res, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Response } from "express";
import { AdminGuard } from "../auth/admin.guard";
import { SspService, type SspFilters } from "./ssp.service";
import { SspMail } from "./ssp-mail";

// File names in a download header, safe for every browser
const disposition = (type: "inline" | "attachment", name: string) =>
  `${type}; filename="${name.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "")}"; filename*=UTF-8''${encodeURIComponent(name)}`;

// SSP course pre-registration: public form, uploads and the admin side
@Controller()
export class SspController {
  constructor(
    private readonly ssp: SspService,
    private readonly mail: SspMail
  ) {}

  @Get("public/ssp/courses")
  courses() {
    return this.ssp.courses();
  }

  // One file at a time. Largest allowed upload is 10 MB (certificates); the ID limit is checked in the service.
  @Post("public/ssp-docs")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 10 * 1024 * 1024 + 1, files: 1 } }))
  upload(@UploadedFile() file?: { buffer: Buffer; originalname: string }, @Body() body?: Record<string, unknown>) {
    return this.ssp.upload(file, body?.kind);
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
  @Get("admin/ssp-batches")
  batches() {
    return this.ssp.batches();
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

  // Soft delete: moves the entry to Deleted entries
  @UseGuards(AdminGuard)
  @Delete("admin/ssp/:id")
  remove(@Param("id") id: string) {
    return this.ssp.softDelete(id);
  }

  // Sends the confirmation email to the candidate again
  @UseGuards(AdminGuard)
  @Post("admin/ssp/:id/email")
  @HttpCode(200)
  email(@Param("id") id: string) {
    return this.mail.send(id, true);
  }

  @UseGuards(AdminGuard)
  @Post("admin/ssp/:id/restore")
  @HttpCode(200)
  restore(@Param("id") id: string) {
    return this.ssp.restore(id);
  }

  @UseGuards(AdminGuard)
  @Delete("admin/ssp/:id/permanent")
  purge(@Param("id") id: string) {
    return this.ssp.purge(id);
  }

  @UseGuards(AdminGuard)
  @Get("admin/ssp/:id/pdf")
  async pdf(@Param("id") id: string, @Query("download") download: string, @Res() res: Response) {
    const out = await this.ssp.pdf(id);
    if (!out) throw new NotFoundException();
    res.set({ "Content-Type": "application/pdf", "Content-Disposition": disposition(download ? "attachment" : "inline", out.filename), "Cache-Control": "private, no-store" });
    res.send(out.pdf);
  }

  @UseGuards(AdminGuard)
  @Get("admin/ssp-docs/:id")
  async file(@Param("id") id: string, @Query("download") download: string, @Res() res: Response) {
    const f = await this.ssp.file(id);
    if (!f) throw new NotFoundException();
    res.set({
      "Content-Type": f.mimeType,
      "Content-Disposition": disposition(download ? "attachment" : "inline", f.filename),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.send(f.data);
  }
}
