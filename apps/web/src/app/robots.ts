import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/settings";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/pay/", "/booking/", "/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
