import Link from "next/link";
import { cached } from "@/lib/api";
import type { Metadata } from "next";
import { getSite, parsePairs, parseLinks, parseTiles } from "@/lib/settings";
import type { Course, CscsCard } from "@/lib/types";
import CardFinder from "@/components/CardFinder";
import JsonLd from "@/components/JsonLd";
import MapPanel from "@/components/MapPanel";
import { TYPE_HINT, TYPE_LABEL } from "@/lib/pricing";
import CourseCard from "@/components/CourseCard";
import PhotoTile from "@/components/PhotoTile";

// Which courses show as quick links on each photo tile, and the text used when admin gives none
const TILE_CATEGORY: Record<string, string> = { "/citb-courses": "CITB", "/cscs-cards": "CSCS", "/first-aid": "FIRST_AID", "/nvq": "NVQ" };
const TILE_TEXT: Record<string, string> = {
  CITB: "SMSTS, SSSTS and the CITB HS&E test, in class in Southall or live online.",
  CSCS: "Green card course, card applications and help choosing the right card.",
  FIRST_AID: "One day Emergency First Aid at Work, certificate on the day.",
  NVQ: "Construction NVQs for experienced workers, assessed on site.",
};
const shortTitle = (t: string) => t.replace(/\s*\(.*\)$/, "").replace(/^CITB /, "").slice(0, 32);
const TYPE_ICON: Record<string, React.ReactNode> = {
  CLASSROOM: (<><path d="M3 20h18M5 20V9l7-4 7 4v11" /><path d="M9 20v-6h6v6" /></>),
  ONLINE: (<><rect x="3" y="4" width="18" height="12" /><path d="M8 20h8M12 16v4" /><path d="M10 8.5l4 1.5-4 1.5z" /></>),
  SELF_PACED: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
};

// Served from cache. Refreshed every minute and straight after any admin change.
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSite();
  return { description: settings.seoDescription, alternates: { canonical: "/" } };
}

export default async function HomePage() {
  const [site, allCourses, cards] = await Promise.all([
    getSite(),
    cached<Course[]>("/public/courses", []),
    cached<CscsCard[]>("/public/cards", []),
  ]);
  const settings = site.settings;
  const courses = allCourses.slice(0, 6);
  const policies = site.pages.filter((p) => p.showAtBooking);
  const tiles = parseTiles(settings.homeTiles);
  const WHY = parsePairs(settings.whyPoints).map((p) => [p.title, p.text]);
  const faqs = parsePairs(settings.faqs);
  const steps = parsePairs(settings.homeSteps).map((p, i) => [String(i + 1), p.title, p.text]);
  const tel = (n: string) => `tel:${n.replace(/\s/g, "")}`;
  const logos = (settings.partnerLogos ?? "").split("\n").map((l) => l.trim()).filter((l) => l.startsWith("/") || /^https?:\/\//.test(l));

  return (
    <>
      <section className="border-b border-line bg-hero">
        <div className="wrap grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="text-sm font-semibold text-brand">{settings.heroKicker}</p>
            <h1 className="mt-3 text-4xl font-semibold leading-[1.1] text-navy sm:text-[56px]">{settings.heroTitle}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink/70">{settings.heroSubtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {parseLinks(settings.heroButtons).map((b, i) => (
                <Link key={b.href + b.label} href={b.href} className={i === 0 ? "btn" : "btn-outline"}>
                  {b.label}
                </Link>
              ))}
            </div>
            {policies.length ? (
              <p className="mt-6 text-sm text-ink/60">
                Please read our{" "}
                {policies.map((p, i) => (
                  <span key={p.id}>
                    {i > 0 ? (i === policies.length - 1 ? " and " : ", ") : ""}
                    <Link href={`/policies/${p.slug}`} className="link">{p.title}</Link>
                  </span>
                ))}{" "}
                before you book.
              </p>
            ) : null}
          </div>
          {settings.heroImage ? (
            <div className="relative mr-4 mb-4">
              <div className="absolute -bottom-4 -right-4 h-full w-full bg-teal" aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={settings.heroImage} alt="Construction site safety training" fetchPriority="high" className="relative w-full object-cover" style={{ aspectRatio: "2 / 1" }} />
            </div>
          ) : (
            <div className="bg-teal p-8 sm:p-10">
              <p className="text-sm font-semibold text-navy">Why book with us</p>
              <ul className="mt-5 space-y-5">
                {WHY.map(([title, text]) => (
                  <li key={title}>
                    <span className="block font-semibold text-ink">{title}</span>
                    <span className="block text-[15px] text-ink/80">{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {settings.heroImage ? (
        <section className="bg-teal">
          <ul className="wrap grid gap-6 py-7 sm:grid-cols-2 lg:grid-cols-4">
            {WHY.map(([title, text]) => (
              <li key={title} className="flex gap-4">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center bg-white text-navy">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span>
                  <span className="block font-semibold text-ink">{title}</span>
                  <span className="block text-[15px] text-ink/80">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tiles.length ? (
        <section className="wrap mt-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal">Start here</p>
              <h2 className="accent mt-2 text-2xl font-semibold text-navy sm:text-3xl">What do you need?</h2>
            </div>
            <Link href="/courses" className="link text-sm">See all courses and tests</Link>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {tiles.map((t) => {
              const cat = TILE_CATEGORY[t.href.split(/[?#]/)[0]];
              const chips = cat
                ? allCourses.filter((c) => c.category === cat).slice(0, 3).map((c) => ({ label: shortTitle(c.title), href: `/book/${c.slug}` }))
                : [];
              return (
                <PhotoTile key={t.href + t.label} title={t.label} href={t.href} image={t.image} text={t.text || TILE_TEXT[cat ?? ""] || ""} chips={chips} />
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="wrap mt-6 grid gap-4 sm:grid-cols-3">
        {(["CLASSROOM", "ONLINE", "SELF_PACED"] as const).map((t) => (
          <Link
            key={t}
            href={`/courses?type=${t}`}
            data-reveal
            className="group relative flex items-start gap-5 overflow-hidden border border-line bg-gradient-to-br from-white to-neutral/40 p-6 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-[0_18px_40px_rgba(25,61,104,0.12)]"
          >
            <span className="absolute inset-x-0 top-0 h-1 bg-teal" aria-hidden="true">
              <span className="block h-full origin-left scale-x-0 bg-brand transition-transform duration-500 group-hover:scale-x-100" />
            </span>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center bg-brand/10 text-brand transition-colors duration-300 group-hover:bg-brand group-hover:text-white" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{TYPE_ICON[t]}</svg>
            </span>
            <span className="flex-1">
              <span className="block text-lg font-semibold text-navy">{TYPE_LABEL[t]} courses</span>
              <span className="mt-1 block text-[15px] text-ink/70">{TYPE_HINT[t]}</span>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand">
                View details
                <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </span>
            </span>
          </Link>
        ))}
      </section>

      <section className="wrap mt-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal">Book online</p>
            <h2 className="accent mt-2 text-2xl font-semibold text-navy sm:text-3xl">Our popular courses</h2>
          </div>
          <Link href="/courses" className="link text-sm">See all courses</Link>
        </div>
        {courses.length ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => <CourseCard key={c.id} course={c} />)}
          </div>
        ) : (
          <p className="card mt-6 text-ink/70">Courses will appear here once they are added in the admin panel.</p>
        )}
      </section>

      <section className="mt-16 bg-neutral py-14">
        <div className="wrap">
        <h2 className="accent text-2xl font-semibold text-navy sm:text-3xl">Booking takes two minutes</h2>
        <div className={`mt-6 grid gap-4 ${steps.length > 3 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
          {steps.map(([n, title, text]) => (
            <div key={n} className="card">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-error text-sm font-semibold text-white">{n}</span>
              <p className="mt-3 font-semibold text-navy">{title}</p>
              <p className="mt-1 text-sm text-ink/70">{text}</p>
            </div>
          ))}
        </div>
        </div>
      </section>

      {cards.length ? (
        <section className="wrap mt-16 grid items-center gap-8 lg:grid-cols-2">
          <div>
            <h2 className="accent text-2xl font-semibold text-navy sm:text-3xl">Apply for your CSCS card with us</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink/70">
              {settings.cardsBlurb}
            </p>
            <Link href="/cscs-cards" className="link mt-4 inline-block">See all {cards.length} card types</Link>
          </div>
          <CardFinder cards={cards.map((c) => ({ slug: c.slug, title: c.title, validity: c.validity, colour: c.colour }))} />
        </section>
      ) : null}

      {faqs.length ? (
        <section className="wrap mt-16">
          <h2 className="accent text-2xl font-semibold text-navy sm:text-3xl">Questions people ask</h2>
          <div className="mt-6 grid gap-x-8 lg:grid-cols-2">
            {faqs.map((f) => (
              <details key={f.title} className="group border-b border-line py-4">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-semibold text-navy [&::-webkit-details-marker]:hidden">
                  {f.title}
                  <span className="mt-0.5 text-xl leading-none text-brand group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-3 text-[15px] leading-relaxed text-ink/70">{f.text}</p>
              </details>
            ))}
          </div>
          <Link href="/faqs" className="link mt-6 inline-block">See all questions and answers</Link>
        </section>
      ) : null}

      <section className="wrap mt-16">
        <div className="grid border border-line lg:grid-cols-2">
        <div className="border-l-4 border-teal bg-gradient-to-br from-brand/[0.07] to-teal/[0.14] p-8 text-ink sm:p-10">
          <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Visit our training centre</h2>
          <p className="mt-4 text-ink/80">{settings.address}</p>
          <dl className="mt-6 space-y-3 text-sm">
            <div><dt className="text-ink/60">Phone lines open</dt><dd className="font-semibold text-navy">{settings.hours}</dd></div>
            <div>
              <dt className="text-ink/60">Call us</dt>
              <dd className="font-semibold text-navy">
                {[settings.phone1, settings.phone2].filter(Boolean).map((n, i) => (
                  <span key={n}>{i > 0 ? " or " : ""}<a href={tel(n)} className="hover:underline">{n}</a></span>
                ))}
              </dd>
            </div>
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={tel(settings.phone1)} className="btn">Call now</a>
            {settings.whatsapp ? (
              <a href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="btn-outline">
                WhatsApp us
              </a>
            ) : null}
          </div>
        </div>
        <MapPanel address={settings.address} />
        </div>
      </section>

      {logos.length ? (
        <section className="wrap py-12">
          <p className="text-center text-sm font-semibold text-ink/60">Approved and accredited</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-14 gap-y-6">
            {logos.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt="Partner logo" className="h-16 w-auto object-contain" />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
