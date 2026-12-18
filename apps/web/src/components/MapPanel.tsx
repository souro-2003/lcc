"use client";

import { useState } from "react";

// The map only loads when the visitor asks for it, so Google sets no cookies before then
// and the page stays fast.
export default function MapPanel({ address }: { address: string }) {
  const [show, setShow] = useState(false);
  const q = encodeURIComponent(address);
  if (show) {
    return (
      <iframe
        title="Map of our training centre"
        src={`https://www.google.com/maps?q=${q}&output=embed`}
        className="h-full min-h-[320px] w-full border-0"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    );
  }
  return (
    <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-4 bg-neutral/50 p-8 text-center">
      <svg viewBox="0 0 24 24" className="h-12 w-12 text-navy" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
        <circle cx="12" cy="9.5" r="2.5" />
      </svg>
      <p className="max-w-sm text-sm text-ink/70">The map is provided by Google. It loads only when you choose to show it.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => setShow(true)} className="btn btn-sm">Show map</button>
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">
          Get directions
        </a>
      </div>
    </div>
  );
}
