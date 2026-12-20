"use client";

import { useEffect } from "react";

// Bar above a printable page. It opens the print window by itself; choose "Save as PDF" there for a PDF.
// The bar itself never prints.
export default function PrintBar({ back, label }: { back: string; label: string }) {
  // Waits for every picture (logo, uploaded documents) so none prints blank
  useEffect(() => {
    let gone = false;
    const imgs = Array.from(document.images).filter((i) => !i.complete);
    const loaded = Promise.all(imgs.map((i) => new Promise((r) => { i.addEventListener("load", r, { once: true }); i.addEventListener("error", r, { once: true }); })));
    const limit = new Promise((r) => setTimeout(r, 8000));
    Promise.race([loaded, limit]).then(() => setTimeout(() => !gone && window.print(), 400));
    return () => { gone = true; };
  }, []);
  return (
    <div className="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-6 py-3">
      <a href={back} className="text-sm font-semibold text-brand hover:underline">Back to admin</a>
      <p className="text-sm text-ink/70">{label} In the print window choose <b>Save as PDF</b> to keep a PDF copy.</p>
      <button type="button" onClick={() => window.print()} className="btn btn-sm">Print or save as PDF</button>
    </div>
  );
}
