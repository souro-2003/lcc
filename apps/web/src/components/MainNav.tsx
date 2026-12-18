"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

// Main menu with a line under the page you are on.
export default function MainNav({ links }: { links: { label: string; href: string }[] }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const current = pathname + (params.toString() ? `?${params}` : "");

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.includes("?")) return current === href;
    return pathname === href || pathname.startsWith(href + "/");
  };

  return (
    <nav aria-label="Main" className="hidden items-center gap-x-1 text-[15px] font-semibold lg:flex">
      {links.map((l) => {
        const active = isActive(l.href);
        return (
          <Link
            key={l.href + l.label}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`relative px-3 py-2 transition-colors ${active ? "text-brand" : "text-ink hover:text-brand"}`}
          >
            {l.label}
            <span className={`absolute inset-x-3 -bottom-0.5 h-[3px] bg-brand transition-opacity ${active ? "opacity-100" : "opacity-0"}`} />
          </Link>
        );
      })}
    </nav>
  );
}
