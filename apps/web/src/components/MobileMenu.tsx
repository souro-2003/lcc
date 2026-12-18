"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { MenuGroup } from "@/lib/menu";

// Menu for phones and tablets: each section opens to show its pages.
export default function MobileMenu({ groups }: { groups: MenuGroup[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [pathname]);

  return (
    <details ref={ref} className="group lg:hidden">
      <summary className="flex h-11 w-11 cursor-pointer list-none items-center justify-center border border-line text-navy [&::-webkit-details-marker]:hidden" aria-label="Open menu">
        <svg viewBox="0 0 24 24" className="h-6 w-6 group-open:hidden" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
        </svg>
        <svg viewBox="0 0 24 24" className="hidden h-6 w-6 group-open:block" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
        </svg>
      </summary>
      <nav className="absolute inset-x-0 top-full z-30 max-h-[75vh] overflow-y-auto border-b border-line bg-white shadow-lg" aria-label="Main">
        <ul className="wrap divide-y divide-line py-2">
          <li><Link href="/" className="block py-4 text-base font-semibold text-ink">Home</Link></li>
          {groups.map((g) => (
            <li key={g.label}>
              <details className="group/sub">
                <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-base font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {g.label}
                  <svg viewBox="0 0 24 24" className="h-5 w-5 text-ink/50 transition-transform group-open/sub:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 9l6 6 6-6" strokeLinecap="round" /></svg>
                </summary>
                <ul className="mb-3 border-l-2 border-teal pl-4">
                  {g.items.map((it) => (
                    <li key={it.href + it.label}>
                      <Link href={it.href} className="block py-2.5 text-[15px] text-ink/80 hover:text-brand">{it.label}</Link>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}
