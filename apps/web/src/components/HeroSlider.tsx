"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

export type HeroSlide = {
  kicker: string;
  title: string;
  text: string;
  image: string;
  cta?: { label: string; href: string };
  more?: { label: string; href: string }[];
  note?: React.ReactNode;
};

const DELAY = 6500;

// Home page banner. Slides change by themselves, stop while the mouse or keyboard is on them,
// and can be changed with the dots, the arrows, the arrow keys or a swipe.
// With motion turned off on the device, slides only change when the visitor asks.
export default function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);
  const startX = useRef<number | null>(null);
  const count = slides.length;

  const go = useCallback((n: number) => setActive(((n % count) + count) % count), [count]);

  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (count < 2 || paused || still) return;
    const t = setTimeout(() => {
      if (!document.hidden) go(active + 1);
    }, DELAY);
    return () => clearTimeout(t);
  }, [active, paused, still, count, go]);

  if (!count) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured courses"
      className="hero-slider relative overflow-hidden bg-navy"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(active + 1);
        if (e.key === "ArrowLeft") go(active - 1);
      }}
      onPointerDown={(e) => (startX.current = e.clientX)}
      onPointerUp={(e) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 60) go(active + (dx < 0 ? 1 : -1));
      }}
    >
      <div className="grid">
        {slides.map((s, i) => {
          const on = i === active;
          const Heading = i === 0 ? "h1" : "h2";
          return (
            <div
              key={s.title + i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={!on}
              inert={!on}
              className={`hero-slide relative [grid-area:1/1] ${on ? "is-on" : ""}`}
            >
              {/* The picture fills the whole banner, with a navy shade on the left behind the words */}
              {s.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={s.image}
                  alt=""
                  fetchPriority={i === 0 ? "high" : "low"}
                  loading={i === 0 ? "eager" : "lazy"}
                  decoding="async"
                  className="hero-bg absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-bar" />
              )}
              <div className="hero-shade absolute inset-0" aria-hidden="true" />
              <div className="wrap relative flex min-h-[520px] items-center pb-24 pt-14 sm:min-h-[560px] lg:min-h-[600px]">
                <div className="hero-copy max-w-2xl text-white">
                  {s.kicker ? <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#bfe0ff]">{s.kicker}</p> : <span />}
                  <Heading className="mt-4 text-4xl font-extrabold uppercase leading-[1.05] tracking-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.25)] sm:text-5xl xl:text-[60px]">
                    {s.title}
                  </Heading>
                  {s.text ? <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/90">{s.text}</p> : <span />}
                  <div className="mt-8 flex flex-wrap gap-3">
                    {s.cta ? (
                      <Link href={s.cta.href} className="group inline-flex min-h-[54px] items-center gap-3 bg-white px-8 text-base font-semibold text-navy shadow-[0_10px_24px_rgba(0,0,0,0.18)] transition-colors hover:bg-brand hover:text-white">
                        {s.cta.label}
                        <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </Link>
                    ) : null}
                    {(s.more ?? []).map((m) => (
                      <Link key={m.href + m.label} href={m.href} className="inline-flex min-h-[54px] items-center border border-white/60 bg-white/10 px-6 font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-navy">
                        {m.label}
                      </Link>
                    ))}
                  </div>
                  {s.note ? <div className="hero-note mt-6 text-sm text-white/80">{s.note}</div> : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {count > 1 ? (
        <div className="wrap pointer-events-none absolute inset-x-0 bottom-7 flex items-center justify-between">
          <div className="pointer-events-auto flex items-center gap-2" role="tablist" aria-label="Choose a slide">
            {slides.map((s, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`Show slide ${i + 1}: ${s.title}`}
                onClick={() => go(i)}
                className={`relative h-2 overflow-hidden transition-all duration-300 ${i === active ? "w-12 bg-white/30" : "w-2 bg-white/50 hover:bg-white"}`}
              >
                {i === active ? <span key={active} className={`hero-progress absolute inset-y-0 left-0 bg-white ${paused || still ? "is-paused" : ""}`} /> : null}
              </button>
            ))}
          </div>
          <div className="pointer-events-auto hidden gap-2 sm:flex">
            {[-1, 1].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => go(active + d)}
                aria-label={d < 0 ? "Previous slide" : "Next slide"}
                className="flex h-12 w-12 items-center justify-center border border-white/50 bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-navy"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                  <path d={d < 0 ? "M19 12H5M11 6l-6 6 6 6" : "M5 12h14M13 6l6 6-6 6"} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
