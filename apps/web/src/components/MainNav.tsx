"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { MenuGroup } from "@/lib/menu";

// Desktop menu with dropdowns. A dropdown opens when the mouse moves over a menu name or the
// keyboard reaches it; clicking the name opens that section's own page. Escape closes it.
export default function MainNav({ groups }: { groups: MenuGroup[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => setOpen(null), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const enter = (i: number) => {
    if (timer.current) clearTimeout(timer.current);
    setOpen(i);
  };
  const leave = () => {
    timer.current = setTimeout(() => setOpen(null), 180);
  };
  const activeGroup = (g: MenuGroup) =>
    pathname === g.href || g.items.some((it) => it.href.split("#")[0] === pathname && it.href !== "/courses");

  return (
    <nav ref={ref} aria-label="Main" className="hidden items-stretch self-stretch lg:flex">
      {groups.map((g, i) => {
        const isOpen = open === i;
        const active = activeGroup(g);
        return (
          <div
            key={g.label}
            className="relative flex items-stretch"
            onMouseEnter={() => enter(i)}
            onMouseLeave={leave}
            onFocus={() => enter(i)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(null);
            }}
          >
            <Link
              href={g.href}
              aria-expanded={isOpen}
              aria-haspopup="true"
              className={`relative flex items-center gap-1.5 whitespace-nowrap px-3 text-[15px] font-semibold transition-colors xl:px-4 ${
                active || isOpen ? "text-brand" : "text-ink hover:text-brand"
              }`}
            >
              {g.label}
              <svg viewBox="0 0 24 24" className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className={`absolute inset-x-3.5 bottom-0 h-[3px] bg-brand ${active ? "opacity-100" : "opacity-0"}`} />
            </Link>
            {isOpen ? (
              <div className="drop-in absolute left-0 top-full z-40 w-[340px] border-t-[3px] border-t-brand border border-line bg-white py-2 shadow-[0_16px_40px_rgba(25,61,104,0.14)]">
                {g.items.map((it, n) => (
                  <Link
                    key={it.href + it.label}
                    href={it.href}
                    className={`block px-5 py-3 text-[15px] transition-colors hover:bg-brand/5 hover:text-brand ${
                      n === 0 ? "font-semibold text-navy" : "text-ink/85"
                    } ${pathname === it.href ? "bg-brand/5 text-brand" : ""}`}
                  >
                    {it.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}
