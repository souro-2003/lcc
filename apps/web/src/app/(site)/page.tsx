import Link from "next/link";
import { cached } from "@/lib/api";
import { getSite, parseLinks } from "@/lib/settings";
import type { Course } from "@/lib/types";
import { TYPE_HINT, TYPE_LABEL } from "@/lib/pricing";
import CourseCard from "@/components/CourseCard";

// Served from cache. Refreshed every minute and straight after any admin change.
export const revalidate = 60;

export default async function HomePage() {
  const [site, allCourses] = await Promise.all([getSite(), cached<Course[]>("/public/courses", [])]);
  const settings = site.settings;
  const courses = allCourses.slice(0, 6);
  const policies = site.pages.filter((p) => p.showAtBooking);

  return (
    <>
      <section
        className="bg-gradient-to-br from-navy via-navy-light to-brand-dark bg-cover bg-center text-white"
        style={
          settings.heroImage
            ? { backgroundImage: `linear-gradient(rgba(16,28,44,0.72), rgba(16,28,44,0.72)), url("${encodeURI(settings.heroImage)}")` }
            : undefined
        }
      >
        <div className="wrap py-16 sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-pink-200">{settings.heroKicker}</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">{settings.heroTitle}</h1>
          <p className="mt-5 max-w-xl text-lg text-slate-200">{settings.heroSubtitle}</p>
          <div className="mt-8 flex max-w-2xl flex-wrap gap-3">
            {parseLinks(settings.heroButtons).map((b) => (
              <Link key={b.href + b.label} href={b.href} className="btn px-8 py-4 text-base uppercase shadow-lg">
                {b.label}
              </Link>
            ))}
          </div>
          {policies.length ? (
            <p className="mt-6 text-sm text-slate-300">
              Please read our{" "}
              {policies.map((p, i) => (
                <span key={p.id}>
                  {i > 0 ? (i === policies.length - 1 ? " and " : ", ") : ""}
                  <Link href={`/policies/${p.slug}`} className="underline hover:text-white">{p.title}</Link>
                </span>
              ))}{" "}
              before you book.
            </p>
          ) : null}
        </div>
      </section>

      <section className="wrap -mt-8 grid gap-4 sm:grid-cols-3">
        {(["CLASSROOM", "ONLINE", "SELF_PACED"] as const).map((t) => (
          <Link key={t} href={`/courses?type=${t}`} className="card transition hover:border-brand">
            <p className="font-semibold text-navy">{TYPE_LABEL[t]} courses</p>
            <p className="mt-1 text-sm text-slate-600">{TYPE_HINT[t]}</p>
          </Link>
        ))}
      </section>

      <section className="wrap mt-14">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-navy sm:text-3xl">Our popular courses</h2>
          <Link href="/courses" className="text-sm font-semibold text-brand hover:underline">See all</Link>
        </div>
        {courses.length ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => <CourseCard key={c.id} course={c} />)}
          </div>
        ) : (
          <p className="card mt-6 text-slate-600">Courses will appear here once they are added in the admin panel.</p>
        )}
      </section>

      <section className="wrap mt-16">
        <h2 className="text-2xl font-bold text-navy sm:text-3xl">Booking takes two minutes</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            ["1", "Choose a course", "Pick classroom, online or self paced."],
            ["2", "Tell us who you are", "Name, email and mobile. No account or password."],
            ["3", "Pay securely", "Pay in full, or pay a deposit where it is offered."],
          ].map(([n, title, text]) => (
            <div key={n} className="card">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-light font-bold text-brand">{n}</span>
              <p className="mt-3 font-semibold text-navy">{title}</p>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
