"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Search button that opens a full width search bar under the header.
export default function SearchToggle() {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (open) input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={open ? "Close search" : "Search courses"}
        className={`flex h-11 w-11 items-center justify-center border transition-colors ${open ? "border-brand bg-brand text-white" : "border-line text-navy hover:border-brand hover:text-brand"}`}
      >
        {open ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" strokeLinecap="round" /></svg>
        )}
      </button>
      {open ? (
        <div className="absolute inset-x-0 top-full z-30 border-b border-line bg-white shadow-[0_16px_30px_rgba(25,61,104,0.08)]">
          <form action="/courses" role="search" className="wrap flex flex-wrap items-center gap-4 py-6 sm:flex-nowrap">
            <label htmlFor="site-search" className="text-xl font-semibold text-navy sm:text-2xl">Search courses</label>
            <div className="flex w-full flex-1">
              <input
                ref={input}
                id="site-search"
                name="q"
                placeholder="e.g. SMSTS, green card, first aid"
                className="min-w-0 flex-1 border-2 border-brand px-4 py-3 text-base text-ink outline-none"
              />
              <button aria-label="Search" className="flex w-16 items-center justify-center bg-brand text-white hover:bg-navy">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" strokeLinecap="round" /></svg>
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
