"use client";

import Link from "next/link";
import { useState } from "react";

export type Offer = { key: string; tag: string; text: string; href: string; cta: string; code?: string };

// Moving offers strip under the header: coupon codes (with a Copy button) and every course on offer.
// It stops while the mouse is over it so links and buttons are easy to press,
// and stays still for people who turn motion off.
export default function OffersStrip({ offers }: { offers: Offer[] }) {
  const [copied, setCopied] = useState("");
  if (!offers.length) return null;
  // Repeat short lists so the moving row is always wider than the screen
  const row = offers.length < 4 ? [...offers, ...offers, ...offers] : offers;

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const t = document.createElement("textarea");
      t.value = code;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(code);
    setTimeout(() => setCopied(""), 1800);
  };

  const item = (o: Offer, n: number, hidden: boolean) => (
    <div key={o.key + n + (hidden ? "h" : "")} aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-3 px-6 text-sm text-ink/85">
      <span className="bg-error px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white">{o.tag}</span>
      <span className="font-medium">{o.text}</span>
      {o.code ? (
        <button
          type="button"
          tabIndex={hidden ? -1 : undefined}
          onClick={() => copy(o.code!)}
          className="flex items-center gap-2 border border-dashed border-error/60 bg-white px-2.5 py-1 font-semibold tracking-wide text-error transition-colors hover:border-solid hover:bg-error hover:text-white"
          aria-label={`Copy code ${o.code}`}
        >
          {o.code}
          <span className="flex items-center gap-1 border-l border-current/30 pl-2 text-xs font-semibold normal-case tracking-normal">
            {copied === o.code ? (
              <>
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M5 12l5 5L20 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Copied
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="8" y="8" width="12" height="12" /><path d="M16 8V4H4v12h4" /></svg>
                Copy
              </>
            )}
          </span>
        </button>
      ) : null}
      <Link href={o.href} tabIndex={hidden ? -1 : undefined} className="font-semibold text-brand hover:underline">
        {o.cta}
      </Link>
      <span className="ml-3 h-1.5 w-1.5 bg-teal" aria-hidden="true" />
    </div>
  );

  return (
    <section aria-label="Current offers" className="offers relative">
      <div className="flex h-11 items-stretch">
        <p className="relative z-10 flex shrink-0 items-center gap-2 bg-brand/10 px-4 text-sm font-semibold text-brand sm:px-6">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M20 12l-8 8-9-9V3h8z" strokeLinejoin="round" /><circle cx="7.5" cy="7.5" r="1.5" /></svg>
          Offers
        </p>
        <div className="offers-mask relative flex-1 overflow-hidden">
          <div className="offers-track flex h-full w-max items-center">
            <div className="flex items-center">{row.map((o, n) => item(o, n, false))}</div>
            <div className="flex items-center" aria-hidden="true">{row.map((o, n) => item(o, n, true))}</div>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{copied ? `Code ${copied} copied` : ""}</p>
    </section>
  );
}
