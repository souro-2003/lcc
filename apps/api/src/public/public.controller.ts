import { Controller, Get, Param } from "@nestjs/common";
import { PrismaService } from "../prisma.service";
import { DEFAULT_SETTINGS } from "../util";

// Read only data for the public website. The website caches these answers.
@Controller("public")
export class PublicController {
  constructor(private readonly db: PrismaService) {}

  @Get("site")
  async site() {
    const [rows, pages] = await Promise.all([
      this.db.setting.findMany(),
      this.db.contentPage.findMany({
        orderBy: { title: "asc" },
        select: { id: true, slug: true, title: true, showInFooter: true, showAtBooking: true },
      }),
    ]);
    const saved = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    return { settings: { ...DEFAULT_SETTINGS, ...saved }, pages };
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

  @Get("pages/:slug")
  page(@Param("slug") slug: string) {
    return this.db.contentPage.findUnique({ where: { slug } });
  }
}
