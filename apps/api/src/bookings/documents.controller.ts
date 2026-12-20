import { BadRequestException, Body, Controller, Get, HttpCode, NotFoundException, Param, Post, Res, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Response } from "express";
import { PrismaService } from "../prisma.service";
import { AdminGuard } from "../auth/admin.guard";
import { MediaService } from "../media/media.service";
import { clean } from "../util";

const MAX = 6 * 1024 * 1024;
// Uploads never attached to a booking are removed after this long
const UNUSED_MS = 24 * 60 * 60 * 1000;

function imageType(buf: Buffer) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length > 12 && buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return "";
}

// Candidate documents for the CITB HS&E Test form. The browser turns PDFs into page pictures before upload,
// so every stored document is a picture that shows straight in the admin PDF.
@Controller()
export class DocumentsController {
  constructor(
    private readonly db: PrismaService,
    private readonly media: MediaService
  ) {}

  @Post("public/booking-docs")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX, files: 1 } }))
  async upload(@UploadedFile() file?: { buffer: Buffer; originalname: string }, @Body() body?: Record<string, unknown>) {
    if (!file?.buffer?.length) throw new BadRequestException("Please choose a file");
    const type = imageType(file.buffer);
    if (!type) throw new BadRequestException("Please upload a photo, scan or PDF");
    await this.db.bookingDocument.deleteMany({ where: { bookingId: "", createdAt: { lt: new Date(Date.now() - UNUSED_MS) } } }).catch(() => undefined);
    const small = await this.media.compress(file.buffer, type);
    const doc = await this.db.bookingDocument.create({
      data: {
        kind: clean(body?.kind) === "ID" ? "ID" : "OTHER",
        filename: clean(file.originalname, 200),
        mimeType: small.mimeType,
        size: small.data.length,
        data: new Uint8Array(small.data),
      },
      select: { id: true },
    });
    return { id: doc.id };
  }

  @Get("admin/bookings/:id/docs")
  @UseGuards(AdminGuard)
  list(@Param("id") id: string) {
    return this.db.bookingDocument.findMany({
      where: { bookingId: id },
      select: { id: true, kind: true, filename: true, size: true, createdAt: true },
      orderBy: [{ kind: "asc" }, { createdAt: "asc" }],
    });
  }

  @Get("admin/booking-docs/:id")
  @UseGuards(AdminGuard)
  async file(@Param("id") id: string, @Res() res: Response) {
    const doc = await this.db.bookingDocument.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException();
    res.set({ "Content-Type": doc.mimeType, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" });
    res.send(Buffer.from(doc.data));
  }
}
