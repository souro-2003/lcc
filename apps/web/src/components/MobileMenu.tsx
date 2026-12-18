"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Menu button for phones. Closes itself when a link is chosen.
export default function MobileMenu({ links }: { links: { label: string; href: string }[] }) {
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
      <nav className="absolute inset-x-0 top-full z-30 border-b-[3px] border-teal bg-white shadow-lg">
        <ul className="wrap divide-y divide-line py-2">
          {links.map((l) => (
            <li key={l.href + l.label}>
              <Link href={l.href} className="block py-4 text-base font-semibold text-ink hover:text-brand">{l.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}
