import JsonLd from "./JsonLd";
import { SITE_URL } from "@/lib/settings";

// Not shown on the page. Only tells Google where the page sits, for nicer search results.
export default function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  const all = [{ label: "Home", href: "/" }, ...items];
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: all.map((item, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: item.label,
          ...(item.href ? { item: SITE_URL + item.href } : {}),
        })),
      }}
    />
  );
}
