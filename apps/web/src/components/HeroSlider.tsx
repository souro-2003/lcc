"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

export type HeroSlide = {
  tag: string; // large faint word down the left edge, e.g. "CSCS"
  kicker: string;
  title: string;
  text: string;
  image: string;
  cta: { label: string; href: string };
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
      className="hero-slider relative overflow-hidden border-b border-line bg-hero"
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
      {/* Curved colour shape behind the photo */}
      <svg className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[58%] lg:block" viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="heroShape" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0065bd" />
            <stop offset="1" stopColor="#193d68" />
          </linearGradient>
        </defs>
        <path d="M600 0H330C210 110 300 250 170 330C80 390 40 480 0 600h600z" fill="url(#heroShape)" />
        <path d="M600 0H360C250 120 330 260 205 345C120 405 85 490 50 600" fill="none" stroke="#78a2a7" strokeWidth="5" />
      </svg>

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
              {s.tag ? (
                <span
                  className="pointer-events-none absolute inset-y-0 left-4 hidden rotate-180 items-center whitespace-nowrap text-[84px] font-black uppercase leading-none tracking-tight text-navy/[0.07] xl:flex"
                  style={{ writingMode: "vertical-rl" }}
                  aria-hidden="true"
                >
                  {s.tag}
                </span>
              ) : null}
              <div className="wrap relative grid min-h-[580px] items-center gap-10 pb-24 pt-12 lg:grid-cols-[1fr_1.1fr] lg:pb-24 lg:pt-14 xl:pl-28">
                <div className="hero-copy max-w-2xl">
                  <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand">{s.kicker}</p>
                  <Heading className="mt-4 text-4xl font-extrabold uppercase leading-[1.05] tracking-tight text-navy sm:text-5xl xl:text-[58px]">
                    {s.title}
                  </Heading>
                  {s.text ? <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink/70">{s.text}</p> : null}
                  <div className="mt-8 flex flex-wrap gap-3">
                    <Link href={s.cta.href} className="btn group min-h-[54px] gap-3 px-8 text-base">
                      {s.cta.label}
                      <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </Link>
                    {(s.more ?? []).map((m) => (
                      <Link key={m.href + m.label} href={m.href} className="btn-outline min-h-[54px] bg-white/70">
                        {m.label}
                      </Link>
                    ))}
                  </div>
                  {s.note ? <div className="mt-6 text-sm text-ink/60">{s.note}</div> : null}
                </div>
                {s.image ? (
                  <div className="hero-art relative lg:pl-6">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.image}
                      alt={s.title}
                      fetchPriority={i === 0 ? "high" : "low"}
                      loading={i === 0 ? "eager" : "lazy"}
                      decoding="async"
                      className="relative w-full bg-white object-cover shadow-[0_30px_60px_rgba(25,61,104,0.28)]"
                      style={{ aspectRatio: "2 / 1" }}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {count > 1 ? (
        <div className="wrap pointer-events-none absolute inset-x-0 bottom-7 flex items-center justify-between xl:pl-28">
          <div className="pointer-events-auto flex items-center gap-2" role="tablist" aria-label="Choose a slide">
            {slides.map((s, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`Show slide ${i + 1}: ${s.title}`}
                onClick={() => go(i)}
                className={`relative h-2 overflow-hidden transition-all duration-300 ${i === active ? "w-12 bg-brand/20" : "w-2 bg-navy/25 hover:bg-navy/50"}`}
              >
                {i === active ? <span key={active} className={`hero-progress absolute inset-y-0 left-0 bg-brand ${paused || still ? "is-paused" : ""}`} /> : null}
              </button>
            ))}
          </div>
          <div className="pointer-events-auto flex gap-2">
            {[-1, 1].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => go(active + d)}
                aria-label={d < 0 ? "Previous slide" : "Next slide"}
                className="flex h-12 w-12 items-center justify-center border border-white/60 bg-white/90 text-navy shadow-[0_8px_20px_rgba(25,61,104,0.18)] transition-colors hover:bg-brand hover:text-white"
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
