"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Fades sections marked with data-reveal up into view as the visitor scrolls.
// Without JavaScript, or with motion turned off, everything is simply shown.
export default function RevealOnScroll() {
  const pathname = usePathname();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const items = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    items.forEach((el) => {
      // Only hide what is still below the screen, so nothing visible ever flickers
      if (el.getBoundingClientRect().top > window.innerHeight) {
        el.classList.add("will-reveal");
        const siblings = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.hasAttribute("data-reveal")) : [];
        el.style.transitionDelay = `${Math.min(siblings.indexOf(el), 5) * 90}ms`;
        io.observe(el);
      } else el.classList.add("is-in");
    });
    return () => io.disconnect();
  }, [pathname]);
  return null;
}
