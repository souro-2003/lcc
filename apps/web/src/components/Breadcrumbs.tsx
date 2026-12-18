import Link from "next/link";
import JsonLd from "./JsonLd";
import { SITE_URL } from "@/lib/settings";

export default function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  const all = [{ label: "Home", href: "/" }, ...items];
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm text-ink/60">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {all.map((item, i) => (
            <li key={item.label + i} className="flex items-center gap-2">
              {i > 0 ? <span aria-hidden="true">/</span> : null}
              {item.href && i < all.length - 1 ? (
                <Link href={item.href} className="hover:text-brand hover:underline">{item.label}</Link>
              ) : (
                <span aria-current="page" className="font-semibold text-navy">{item.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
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
    </>
  );
}
