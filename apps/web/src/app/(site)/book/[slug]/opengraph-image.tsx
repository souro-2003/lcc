import { ImageResponse } from "next/og";
import { cached } from "@/lib/api";
import { gbp, TYPE_LABEL } from "@/lib/pricing";
import { SITE_URL } from "@/lib/settings";
import type { Course } from "@/lib/types";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Course at Learning Connect Construction, London";

// The picture shown when a course link is shared on WhatsApp, Facebook or LinkedIn
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await cached<Course | null>(`/public/courses/${encodeURIComponent(slug)}`, null);
  let logo = "";
  try {
    const res = await fetch(`${SITE_URL}/lcc_logo.png`);
    if (res.ok) logo = `data:image/png;base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    // Shared picture still works without the logo
  }
  const title = course?.title ?? "Construction training in London";
  const facts = course ? [TYPE_LABEL[course.type], course.duration, course.location].filter(Boolean).join("  ·  ") : "CSCS cards, CITB courses, NVQs and first aid";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#ffffff", padding: "64px 72px", borderTop: "14px solid #0065bd" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {logo ? <img src={logo} width={330} height={85} alt="" /> : <div style={{ fontSize: 34, color: "#193d68", fontWeight: 700 }}>Learning Connect Construction</div>}
          <div style={{ fontSize: 26, color: "#5f8c92", fontWeight: 600 }}>Southall, London</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: title.length > 40 ? 60 : 72, lineHeight: 1.08, color: "#193d68", fontWeight: 700 }}>{title}</div>
          <div style={{ marginTop: 22, fontSize: 30, color: "#4a5a6a" }}>{facts}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 30, color: "#4a5a6a" }}>No account needed. Pay in full or by deposit.</div>
          {course ? <div style={{ display: "flex", background: "#0065bd", color: "#fff", fontSize: 40, fontWeight: 700, padding: "14px 30px" }}>{gbp(course.pricePence)}</div> : null}
        </div>
      </div>
    ),
    size
  );
}
