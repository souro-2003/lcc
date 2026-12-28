"use client";

import { useEffect, useRef, useState } from "react";

// A three dot button that opens a small menu of actions for one row.
// The menu is placed on the page itself, so a scrolling table cannot cut it off.
export default function RowMenu({ label, children }: { label: string; children: React.ReactNode }) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pos) return;
    const close = (e: Event) => {
      if (e.type === "keydown" && (e as KeyboardEvent).key !== "Escape") return;
      if (e.type === "mousedown" && (menu.current?.contains(e.target as Node) || btn.current?.contains(e.target as Node))) return;
      setPos(null);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [pos]);

  function toggle() {
    if (pos) return setPos(null);
    const r = btn.current!.getBoundingClientRect();
    // Opens upwards when there is no room below
    const below = window.innerHeight - r.bottom > 180;
    setPos({ top: below ? r.bottom + 4 : r.top - 4, right: window.innerWidth - r.right });
  }

  const up = pos && pos.top < (btn.current?.getBoundingClientRect().top ?? 0);

  return (
    <>
      <button
        ref={btn}
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={!!pos}
        className={`inline-flex h-9 w-9 items-center justify-center border text-navy transition hover:border-brand hover:bg-brand/10 ${
          pos ? "border-brand bg-brand/10" : "border-line bg-white"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="12" cy="19" r="1.8" />
        </svg>
      </button>
      {pos ? (
        <div
          ref={menu}
          role="menu"
          style={{ position: "fixed", top: pos.top, right: pos.right, transform: up ? "translateY(-100%)" : undefined }}
          className="z-50 min-w-[190px] border border-line bg-white py-1 text-left shadow-lg [&_a]:block [&_a]:w-full [&_a]:px-4 [&_a]:py-2.5 [&_a]:text-sm [&_a]:font-medium [&_a]:text-navy hover:[&_a]:bg-brand/10 [&_button]:block [&_button]:w-full [&_button]:px-4 [&_button]:py-2.5 [&_button]:text-left [&_button]:text-sm [&_button]:font-medium hover:[&_button]:bg-brand/10"
        >
          {children}
        </div>
      ) : null}
    </>
  );
}
