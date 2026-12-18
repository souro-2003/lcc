import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Res,
  Body,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Response } from "express";
import { PrismaService } from "../prisma.service";
import { AdminGuard } from "../auth/admin.guard";
import { clean, isOn } from "../util";
import { MediaService } from "./media.service";

// Large phone photos are fine: they are compressed before they are stored
const MAX = 15 * 1024 * 1024;

// Checks the real file content, not just the name, so only genuine images are stored.
function imageType(buf: Buffer) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length > 6 && (buf.subarray(0, 6).toString() === "GIF87a" || buf.subarray(0, 6).toString() === "GIF89a")) return "image/gif";
  if (buf.length > 12 && buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return "";
}

// Images uploaded in the admin panel. They are kept in the database so they move with it.
@Controller()
export class MediaController {
  constructor(
    private readonly db: PrismaService,
    private readonly media: MediaService
  ) {}

  @Post("admin/media")
  @HttpCode(200)
  @UseGuards(AdminGuard)
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX, files: 1 } }))
  async upload(
    @UploadedFile() file?: { buffer: Buffer; originalname: string; size: number },
    @Body() body?: Record<string, unknown>
  ) {
    if (!file?.buffer?.length) throw new BadRequestException("Please choose an image");
    const type = imageType(file.buffer);
    if (!type) throw new BadRequestException("Please use a JPG, PNG, WebP or GIF image");
    const small = await this.media.compress(file.buffer, type);
    const media = await this.db.media.create({
      data: {
        filename: clean(file.originalname, 200),
        mimeType: small.mimeType,
        size: small.data.length,
        originalSize: file.size,
        library: isOn(body?.library),
        data: new Uint8Array(small.data),
      },
      select: { id: true, size: true },
    });
    return { id: media.id, url: `/media/${media.id}`, size: media.size, originalSize: file.size };
  }

  @Get("admin/media")
  @UseGuards(AdminGuard)
  async list() {
    const [items, used] = await Promise.all([
      this.db.media.findMany({
        select: { id: true, filename: true, mimeType: true, size: true, originalSize: true, library: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      }),
      this.media.inUse(),
    ]);
    return items.map((m) => ({ ...m, inUse: used.has(m.id) }));
  }

  @Delete("admin/media/:id")
  @UseGuards(AdminGuard)
  async remove(@Param("id") id: string) {
    await this.db.media.deleteMany({ where: { id } });
    return { ok: true };
  }

  @Get("public/media/:id")
  async file(@Param("id") id: string, @Res() res: Response) {
    const media = await this.db.media.findUnique({ where: { id } });
    if (!media) throw new NotFoundException();
    res.set({
      "Content-Type": media.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    });
    res.send(Buffer.from(media.data));
  }
}
