import type { MetadataRoute } from "next";
import { cached } from "@/lib/api";
import { getSite, SITE_URL } from "@/lib/settings";
import type { Course, CscsCard } from "@/lib/types";

export const revalidate = 3600;

// Every public page, so Google finds new courses and cards as soon as the admin adds them.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, cards, site] = await Promise.all([
    cached<Course[]>("/public/courses", []),
    cached<CscsCard[]>("/public/cards", []),
    getSite(),
  ]);
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, priority: 1 },
    { url: `${SITE_URL}/courses`, lastModified: now, priority: 0.9 },
    { url: `${SITE_URL}/cscs-cards`, lastModified: now, priority: 0.9 },
    { url: `${SITE_URL}/citb-courses`, lastModified: now, priority: 0.9 },
    { url: `${SITE_URL}/nvq`, lastModified: now, priority: 0.8 },
    { url: `${SITE_URL}/first-aid`, lastModified: now, priority: 0.8 },
    { url: `${SITE_URL}/about`, lastModified: now, priority: 0.5 },
    { url: `${SITE_URL}/contact`, lastModified: now, priority: 0.6 },
    { url: `${SITE_URL}/faqs`, lastModified: now, priority: 0.6 },
    { url: `${SITE_URL}/ssp-registration`, lastModified: now, priority: 0.7 },
    ...courses.map((c) => ({ url: `${SITE_URL}/book/${c.slug}`, lastModified: c.updatedAt ? new Date(c.updatedAt) : now, changeFrequency: "weekly" as const, priority: 0.8, ...(c.imageUrl ? { images: [c.imageUrl.startsWith("http") ? c.imageUrl : SITE_URL + c.imageUrl] } : {}) })),
    ...cards.map((c) => ({ url: `${SITE_URL}/cscs-cards/${c.slug}`, lastModified: now, priority: 0.7 })),
    ...site.pages.map((p) => ({ url: `${SITE_URL}/policies/${p.slug}`, lastModified: now, priority: 0.3 })),
  ];
}
