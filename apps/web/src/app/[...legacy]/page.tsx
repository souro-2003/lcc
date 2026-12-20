import { notFound, permanentRedirect } from "next/navigation";
import { cached } from "@/lib/api";
import { getSite } from "@/lib/settings";
import type { Course, CscsCard } from "@/lib/types";

// Any address the new site does not have. Old addresses from the previous website are sent to the
// matching new page for good (Google moves the ranking across). Anything else is "page not found".

const norm = (p: string) =>
  decodeURIComponent(p).toLowerCase().replace(/[?#].*$/, "").replace(/\/+$/, "").replace(/\.(php|html?|aspx?)$/, "") || "/";

const words = (p: string) => norm(p).split(/[^a-z0-9]+/).filter(Boolean);

export default async function Legacy({ params }: { params: Promise<{ legacy: string[] }> }) {
  const { legacy } = await params;
  const path = "/" + legacy.join("/");
  const here = norm(path);

  // 1. Redirects the admin listed: "old address | new address"
  const site = await getSite();
  for (const line of (site.settings.redirects ?? "").split("\n")) {
    const [from, to] = line.split("|").map((x) => x.trim());
    if (!from || !to) continue;
    const old = norm(from.replace(/^https?:\/\/[^/]+/i, "").replace(/^(?!\/)/, "/"));
    if (old === here) permanentRedirect(to.replace(/^https?:\/\/[^/]+/i, "") || "/");
  }

  // 2. The last part of the old address matches a course or card name
  const last = words(path).join("-");
  if (last) {
    const [courses, cards] = await Promise.all([cached<Course[]>("/public/courses", []), cached<CscsCard[]>("/public/cards", [])]);
    const course = courses.find((c) => c.slug === last || last.endsWith(c.slug));
    if (course) permanentRedirect(`/book/${course.slug}`);
    const card = cards.find((c) => c.slug === last || last.endsWith(c.slug));
    if (card) permanentRedirect(`/cscs-cards/${card.slug}`);
  }

  notFound();
}
