import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { PrismaService } from "../prisma.service";

const LINK = /\/media\/([A-Za-z0-9_-]+)/g;
// Form uploads that were never saved into a course or setting are removed after this long
const UNUSED_GRACE_MS = 6 * 60 * 60 * 1000;

@Injectable()
export class MediaService implements OnApplicationBootstrap {
  private readonly log = new Logger("Images");
  constructor(private readonly db: PrismaService) {}

  // Images uploaded before compression existed are compressed once, in the background after start up.
  // Their links stay the same.
  onApplicationBootstrap() {
    setTimeout(() => void this.compressOld(), 5000);
  }

  private async compressOld() {
    try {
      const old = await this.db.media.findMany({ where: { originalSize: 0 }, select: { id: true } });
      let saved = 0;
      for (const { id } of old) {
        const m = await this.db.media.findUnique({ where: { id } });
        if (!m) continue;
        const buf = Buffer.from(m.data);
        const small = await this.compress(buf, m.mimeType);
        await this.db.media.update({
          where: { id },
          data: { data: new Uint8Array(small.data), mimeType: small.mimeType, size: small.data.length, originalSize: buf.length },
        });
        saved += buf.length - small.data.length;
      }
      if (old.length) this.log.log(`Compressed ${old.length} older image(s), saving ${Math.round(saved / 1024)} KB`);
    } catch (e) {
      this.log.warn(`Could not compress older images: ${(e as Error).message}`);
    }
  }

  // Makes every upload small and fast: turns it the right way up, removes hidden camera data
  // (such as GPS position), fits it within 2000 x 2000 pixels and saves it as WebP.
  // If compressing fails or would not make the file smaller, the original is kept.
  async compress(buf: Buffer, mimeType: string): Promise<{ data: Buffer; mimeType: string }> {
    try {
      const sharp = (await import("sharp")).default;
      const animated = mimeType === "image/gif";
      const out = await sharp(buf, { animated, limitInputPixels: 50_000_000 })
        .rotate()
        .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80, effort: 4 })
        .toBuffer();
      if (out.length < buf.length) return { data: out, mimeType: "image/webp" };
    } catch (e) {
      this.log.warn(`Could not compress an image, keeping the original: ${(e as Error).message}`);
    }
    return { data: buf, mimeType };
  }

  // Every image id the website still uses anywhere: courses, card pages, policy pages and settings
  async inUse(): Promise<Set<string>> {
    const [courses, cards, pages, settings, slides] = await Promise.all([
      this.db.course.findMany({ select: { imageUrl: true, description: true, details: true } }),
      this.db.cscsCard.findMany({ select: { body: true, summary: true, requirements: true } }),
      this.db.contentPage.findMany({ select: { body: true } }),
      this.db.setting.findMany({ select: { value: true } }),
      this.db.heroSlide.findMany({ select: { image: true } }),
    ]);
    const text = [...courses, ...cards, ...pages, ...settings, ...slides].map((row) => Object.values(row).join("\n")).join("\n");
    return new Set([...text.matchAll(LINK)].map((m) => m[1]));
  }

  // Called after a save or delete with the text as it was before. Any image that was used there
  // and is now used nowhere is deleted from the database. Old unused form uploads are cleared too.
  async release(before: (string | null | undefined)[]) {
    try {
      const old = new Set(before.filter(Boolean).flatMap((t) => [...String(t).matchAll(LINK)].map((m) => m[1])));
      const used = await this.inUse();
      const gone = [...old].filter((id) => !used.has(id));
      const stale = await this.db.media.findMany({
        where: { library: false, createdAt: { lt: new Date(Date.now() - UNUSED_GRACE_MS) } },
        select: { id: true },
      });
      const remove = [...new Set([...gone, ...stale.map((m) => m.id).filter((id) => !used.has(id))])];
      if (remove.length) await this.db.media.deleteMany({ where: { id: { in: remove } } });
    } catch (e) {
      // Tidying up must never stop a save from working
      this.log.warn(`Could not remove unused images: ${(e as Error).message}`);
    }
  }
}
