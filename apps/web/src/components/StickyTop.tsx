"use client";

import { useEffect, useRef, useState } from "react";

// Keeps the header on screen. The offers strip under it slides away while the visitor
// scrolls down the page and comes back as soon as they scroll up.
export default function StickyTop({ header, strip }: { header: React.ReactNode; strip: React.ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);
  const turn = useRef(0);
  const dir = useRef(true);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        // Measure from the point where the scroll direction last changed, so slow smooth scrolling still counts
        const down = y > last.current;
        if (down !== dir.current) {
          dir.current = down;
          turn.current = last.current;
        }
        if (y < 120) setHidden(false);
        else if (down && y - turn.current > 40) setHidden(true);
        else if (!down && turn.current - y > 12) setHidden(false);
        last.current = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // The strip floats under the header instead of taking space in the page, so hiding it never
  // moves the page (which would make the browser jump). A plain spacer keeps room for it at the top.
  return (
    <>
      <div className="site-top sticky top-0 z-30 shadow-[0_6px_18px_rgba(25,61,104,0.06)]">
        {header}
        {strip ? (
          <div className={`strip-wrap absolute inset-x-0 top-full grid border-b border-line ${hidden ? "is-hidden" : ""}`}>
            <div className="min-h-0 overflow-hidden">{strip}</div>
          </div>
        ) : null}
      </div>
      {strip ? <div className="h-11" aria-hidden="true" /> : null}
    </>
  );
}
