import { indexNowKey } from "../indexnow";
import { Controller, Get, Param } from "@nestjs/common";
import { PrismaService } from "../prisma.service";
import { DEFAULT_SETTINGS } from "../util";
import { GoogleRating } from "../google-rating";

// Read only data for the public website. The website caches these answers.
@Controller("public")
export class PublicController {
  constructor(
    private readonly db: PrismaService,
    private readonly google: GoogleRating
  ) {}

  @Get("indexnow-key")
  indexNow() {
    return { key: indexNowKey() };
  }

  @Get("site")
  async site() {
    // Brings the Google stars up to date in the background (every 6 hours at most)
    // Waited for (at most 5 seconds) so a hosted server does not stop it halfway
    await Promise.race([this.google.refreshIfOld(), new Promise((r) => setTimeout(r, 5000))]);
    const [rows, pages, promos] = await Promise.all([
      this.db.setting.findMany(),
      this.db.contentPage.findMany({
        orderBy: { title: "asc" },
        select: { id: true, slug: true, title: true, showInFooter: true, showAtBooking: true },
      }),
      this.db.coupon.findMany({ where: { isActive: true, showInHeader: true }, orderBy: { createdAt: "desc" } }),
    ]);
    // The coupon shown in the top bar of the website: the newest one that can still be used
    const now = new Date();
    const promo = promos.find(
      (c) => (!c.expiresAt || c.expiresAt > now) && (c.maxUses === 0 || c.usedCount < c.maxUses)
    );
    // Keys starting with _ are internal markers, not settings
    const saved = Object.fromEntries(rows.filter((r) => !r.key.startsWith("_")).map((r) => [r.key, r.value]));
    return {
      settings: { ...DEFAULT_SETTINGS, ...saved },
      pages,
      promo: promo ? { code: promo.code, type: promo.type, value: promo.value } : null,
    };
  }

  @Get("slides")
  slides() {
    return this.db.heroSlide.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, kicker: true, title: true, text: true, buttonText: true, buttonLink: true, image: true, showQuickButtons: true },
    });
  }

  @Get("courses")
  courses() {
    return this.db.course.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    });
  }

  @Get("courses/:slug")
  course(@Param("slug") slug: string) {
    return this.db.course.findFirst({ where: { slug, isActive: true } });
  }

  @Get("cards")
  cards() {
    return this.db.cscsCard.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { title: "asc" }] });
  }

  @Get("cards/:slug")
  card(@Param("slug") slug: string) {
    return this.db.cscsCard.findFirst({ where: { slug, isActive: true } });
  }

  @Get("pages/:slug")
  page(@Param("slug") slug: string) {
    return this.db.contentPage.findUnique({ where: { slug } });
  }
}
