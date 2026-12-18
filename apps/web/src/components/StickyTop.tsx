"use client";

import { useEffect, useRef, useState } from "react";

// Keeps the header on screen. The offers strip under it slides away while the visitor
// scrolls down the page and comes back as soon as they scroll up.
export default function StickyTop({ header, strip }: { header: React.ReactNode; strip: React.ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < 120) setHidden(false);
        else if (y > last.current + 6) setHidden(true);
        else if (y < last.current - 6) setHidden(false);
        last.current = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="site-top sticky top-0 z-30 shadow-[0_6px_18px_rgba(25,61,104,0.06)]">
      {header}
      {strip ? (
        <div className={`strip-wrap grid border-b border-line ${hidden ? "is-hidden" : ""}`}>
          <div className="min-h-0 overflow-hidden">{strip}</div>
        </div>
      ) : null}
    </div>
  );
}
