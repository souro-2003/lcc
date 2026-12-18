import Link from "next/link";
import { cached } from "@/lib/api";
import { getSite, parseLinks, parseTiles } from "@/lib/settings";
import type { Course } from "@/lib/types";
import { TYPE_HINT, TYPE_LABEL } from "@/lib/pricing";
import CourseCard from "@/components/CourseCard";

const WHY = [
  ["No account needed", "Fill in one short form and you are done."],
  ["Pay your way", "Pay in full, or secure your place with a deposit where offered."],
  ["Learn how it suits you", "Classroom, live online or self paced courses."],
];

// Served from cache. Refreshed every minute and straight after any admin change.
export const revalidate = 60;

export default async function HomePage() {
  const [site, allCourses] = await Promise.all([getSite(), cached<Course[]>("/public/courses", [])]);
  const settings = site.settings;
  const courses = allCourses.slice(0, 6);
  const policies = site.pages.filter((p) => p.showAtBooking);
  const tiles = parseTiles(settings.homeTiles);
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
              <img src={settings.heroImage} alt="Construction training" className="relative h-72 w-full object-cover sm:h-[440px]" />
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
          <ul className="wrap grid gap-6 py-7 sm:grid-cols-3">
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
          <h2 className="accent text-2xl font-semibold text-navy sm:text-3xl">What do you need?</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {tiles.map((t) => (
              <Link key={t.href + t.label} href={t.href} className="group relative block h-72 overflow-hidden bg-navy">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <span
                  className="absolute inset-0"
                  style={{ backgroundImage: "linear-gradient(180deg, rgba(25,61,104,0) 35%, rgba(25,61,104,0.92) 100%)" }}
                />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-6 text-white">
                  <span className="text-2xl font-semibold">{t.label}</span>
                  <span className="border border-white/70 px-3 py-1.5 text-sm font-semibold group-hover:bg-white group-hover:text-navy">View</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="wrap mt-14 grid gap-5 sm:grid-cols-3">
        {(["CLASSROOM", "ONLINE", "SELF_PACED"] as const).map((t) => (
          <Link key={t} href={`/courses?type=${t}`} className="card border-t-4 border-t-teal bg-neutral/40 transition-colors hover:border-brand">
            <p className="text-lg font-semibold text-navy">{TYPE_LABEL[t]} courses</p>
            <p className="mt-1 text-[15px] text-ink/70">{TYPE_HINT[t]}</p>
            <p className="link mt-4 text-sm">View courses</p>
          </Link>
        ))}
      </section>

      <section className="wrap mt-16">
        <div className="flex items-end justify-between gap-4">
          <h2 className="accent text-2xl font-semibold text-navy sm:text-3xl">Our popular courses</h2>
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
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            ["1", "Choose a course", "Pick classroom, online or self paced."],
            ["2", "Tell us who you are", "Name, email and mobile. No account or password."],
            ["3", "Pay securely", "Pay in full, or pay a deposit where it is offered."],
          ].map(([n, title, text]) => (
            <div key={n} className="card">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-error text-sm font-semibold text-white">{n}</span>
              <p className="mt-3 font-semibold text-navy">{title}</p>
              <p className="mt-1 text-sm text-ink/70">{text}</p>
            </div>
          ))}
        </div>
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
