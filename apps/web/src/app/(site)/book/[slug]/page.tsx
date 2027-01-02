import type { Metadata } from "next";
import CourseImage from "@/components/CourseImage";
import ZoomText from "@/components/ZoomText";
import { Suspense } from "react";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import { courseDescription, courseSchema, courseTitle } from "@/lib/seo";
import { SITE_URL } from "@/lib/settings";
import { formatRow, upcoming } from "@/lib/dates";
import { notFound } from "next/navigation";
import { cached } from "@/lib/api";
import { getSite, parsePairs } from "@/lib/settings";
import Link from "next/link";
import type { Course } from "@/lib/types";
import { CATEGORY_LABEL, gbp, savingPence, TYPE_LABEL } from "@/lib/pricing";
import BookingForm from "@/components/BookingForm";
import RichText from "@/components/RichText";

export const revalidate = 60;

// Built on first visit, then served from cache.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const course = await cached<Course | null>(`/public/courses/${encodeURIComponent(slug)}`, null);
  if (!course) return { title: "Course not found" };
  const title = courseTitle(course);
  const description = courseDescription(course);
  return {
    title,
    description,
    alternates: { canonical: `/book/${course.slug}` },
    openGraph: { type: "website", url: `/book/${course.slug}`, title, description, ...(course.imageUrl ? { images: [course.imageUrl] } : {}) },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [course, site, allCourses] = await Promise.all([
    cached<Course | null>(`/public/courses/${encodeURIComponent(slug)}`, null, true),
    getSite(),
    cached<Course[]>("/public/courses", []),
  ]);
  if (!course) notFound();

  const policies = site.pages.filter((p) => p.showAtBooking).map((p) => ({ slug: p.slug, title: p.title }));

  const dateRows = upcoming(course.dates);
  const dates = dateRows.map(formatRow);
  const hse = course.formType === "HSE";
  const faqs = parsePairs(course.faqs ?? "");
  // Other courses in the same menu group first, so visitors and Google find related pages
  const related = allCourses
    .filter((c) => c.slug !== course.slug)
    .sort((a, b) => Number(b.category === course.category) - Number(a.category === course.category) || a.sortOrder - b.sortOrder)
    .slice(0, 3);
  const deposit = course.allowPartial && course.depositPence > 0 && course.depositPence < course.pricePence;

  // Key facts: the standard ones first, then every extra line the admin added as "Label | Value"
  const facts: [string, string][] = [
    ["Course type", TYPE_LABEL[course.type]],
    ["Duration", course.duration],
    ["Where", course.location],
    ["Price", course.wasPricePence && course.wasPricePence > course.pricePence ? `${gbp(course.pricePence)} (normally ${gbp(course.wasPricePence)})` : gbp(course.pricePence)],
    ["Deposit", deposit ? `${gbp(course.depositPence)} today, the rest later` : ""],
    ...(course.details ?? "").split("\n").map((line): [string, string] => {
      const [label, ...rest] = line.split("|");
      return [label.trim(), rest.join("|").trim()];
    }),
  ];
  const shownFacts = facts.filter(([label, value]) => label && value);

  return (
    <div className="bg-soft">
    <Breadcrumbs items={[{ label: "Courses", href: "/courses" }, { label: course.title }]} />
    {course.imageUrl ? (
      <div className="relative max-h-[460px] w-full overflow-hidden bg-navy" style={{ aspectRatio: "16 / 5" }}>
        <CourseImage src={course.imageUrl} alt={course.title} label={course.title} priority className="h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ backgroundImage: "linear-gradient(180deg, rgba(25,61,104,0) 50%, rgba(25,61,104,0.55) 100%)" }} />
      </div>
    ) : null}
    <JsonLd data={courseSchema(course, site.settings, dateRows)} />
    {hse ? (
      <>
        {/* HS&E Test: course details across the top, then the long form in the middle */}
        <section className="border-b border-line bg-white">
          <div className="wrap grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-end">
            <div>
              <div className="flex flex-wrap gap-2">
                <span className="badge">{CATEGORY_LABEL[course.category] ?? course.category}</span>
                <span className="badge">{TYPE_LABEL[course.type]}</span>
              </div>
              <h1 className="mt-4 text-3xl font-semibold text-navy sm:text-[40px] sm:leading-tight">{course.title}</h1>
              {course.summary ? <p className="mt-3 max-w-2xl text-lg text-ink/70">{course.summary}</p> : null}
              {course.description ? (
                <div className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink/70">
                  <RichText text={course.description} />
                </div>
              ) : null}
            </div>
            <div className="lg:border-l lg:border-line lg:pl-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">Test booking from</p>
              <p className="accent mt-1 flex flex-wrap items-baseline gap-3 text-4xl font-semibold text-brand">
                {gbp(course.pricePence)}
                {savingPence(course) ? <s className="text-lg font-medium text-ink/50">{gbp(course.wasPricePence ?? 0)}</s> : null}
              </p>
              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-[15px]">
                {shownFacts.filter(([label]) => label !== "Price").map(([label, value], n) => (
                  <div key={label + n}>
                    <dt className="text-xs text-ink/50">{label}</dt>
                    <dd className="font-medium text-navy"><ZoomText text={value} /></dd>
                  </div>
                ))}
                {course.trainingPence ? (
                  <div>
                    <dt className="text-xs text-ink/50">Training, if needed</dt>
                    <dd className="font-medium text-navy">{gbp(course.trainingPence)}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </div>
        </section>
        <div className="wrap py-10">
          <section id="book" className="mx-auto max-w-6xl scroll-mt-36">
        <Suspense fallback={<div className="card h-96 animate-pulse" />}>
          <BookingForm
            course={{
              id: course.id,
              title: course.title,
              pricePence: course.pricePence,
              allowPartial: course.allowPartial,
              depositPence: course.depositPence,
              dates,
              dateMode: course.dateMode ?? "ONE",
              formType: course.formType,
              trainingPence: course.trainingPence ?? 0,
            }}
            policies={policies}
          />
        </Suspense>
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink/70">
          {site.settings.bookingPoints.split("\n").map((t) => t.trim()).filter(Boolean).map((t) => (
            <li key={t} className="flex items-center gap-2">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-teal" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M5 12l5 5L20 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
              {t}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink/70">
          Prefer to book by phone? Call{" "}
          <a href={`tel:${site.settings.phone1.replace(/\s/g, "")}`} className="link">{site.settings.phone1}</a>, {site.settings.hours}.
        </p>
          </section>
        </div>
      </>
    ) : (
    <div className="wrap grid gap-8 py-8 lg:grid-cols-2">
      <section>
        <div className="flex flex-wrap gap-2">
          <span className="badge">{CATEGORY_LABEL[course.category] ?? course.category}</span>
          <span className="badge">{TYPE_LABEL[course.type]}</span>
        </div>
        <h1 className="mt-4 text-3xl font-semibold text-navy sm:text-4xl">{course.title}</h1>
        {course.summary ? <p className="mt-3 text-lg text-ink/70">{course.summary}</p> : null}
        <p className="accent mt-4 flex flex-wrap items-baseline gap-3 text-3xl font-semibold text-brand">
          {gbp(course.pricePence)}
          {savingPence(course) ? (
            <>
              <s className="text-lg font-medium text-ink/50">{gbp(course.wasPricePence ?? 0)}</s>
              <span className="bg-error px-2.5 py-1 text-sm font-semibold text-white">Save {gbp(savingPence(course))}</span>
            </>
          ) : null}
        </p>

        <dl className="mt-8 border-t border-line">
          {shownFacts.map(([label, value], n) => (
            <div key={label + n} className="flex gap-6 border-b border-line py-3.5 text-[15px]">
              <dt className="w-32 shrink-0 text-ink/55">{label}</dt>
              <dd className="font-medium text-navy"><ZoomText text={value} /></dd>
            </div>
          ))}
        </dl>

        {dates.length ? (
          <div className="mt-6">
            <h2 className="text-lg font-semibold text-navy">{course.dateMode === "ALL" ? "Course dates" : "Available dates"}</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {dates.map((d) => <li key={d} className="badge">{d}</li>)}
            </ul>
          </div>
        ) : null}

        {course.description ? (
          <div className="mt-8 text-[15px] leading-relaxed text-ink/80">
            <RichText text={course.description} />
          </div>
        ) : null}
      </section>

      <section id="book" className="scroll-mt-36 lg:sticky lg:top-[136px] lg:self-start">
        <Suspense fallback={<div className="card h-96 animate-pulse" />}>
          <BookingForm
            course={{
              id: course.id,
              title: course.title,
              pricePence: course.pricePence,
              allowPartial: course.allowPartial,
              depositPence: course.depositPence,
              dates,
              dateMode: course.dateMode ?? "ONE",
              formType: course.formType,
              trainingPence: course.trainingPence ?? 0,
            }}
            policies={policies}
          />
        </Suspense>
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink/70">
          {site.settings.bookingPoints.split("\n").map((t) => t.trim()).filter(Boolean).map((t) => (
            <li key={t} className="flex items-center gap-2">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-teal" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M5 12l5 5L20 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
              {t}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink/70">
          Prefer to book by phone? Call{" "}
          <a href={`tel:${site.settings.phone1.replace(/\s/g, "")}`} className="link">{site.settings.phone1}</a>, {site.settings.hours}.
        </p>
      </section>
    </div>
    )}

    {faqs.length ? (
      <section className="border-t border-line bg-white">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.title, acceptedAnswer: { "@type": "Answer", text: f.text } })),
          }}
        />
        <div className="wrap max-w-4xl py-12">
          <h2 className="text-2xl font-semibold text-navy">{course.title}: questions and answers</h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <details key={f.title} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-medium text-navy">
                  {f.title}
                  <span className="text-xl leading-none text-brand transition group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-2 text-[15px] leading-relaxed text-ink/75">{f.text}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    ) : null}

    {related.length ? (
      <section className="border-t border-line">
        <div className="wrap py-12">
          <h2 className="text-xl font-semibold text-navy">Other courses you may need</h2>
          <ul className="mt-5 grid gap-x-8 sm:grid-cols-3">
            {related.map((c) => (
              <li key={c.slug} className="border-t border-line">
                <Link href={`/book/${c.slug}`} className="group flex items-baseline justify-between gap-4 py-4">
                  <span>
                    <span className="block font-medium text-navy group-hover:text-brand">{c.title}</span>
                    <span className="text-sm text-ink/60">{TYPE_LABEL[c.type]}{c.duration ? `, ${c.duration}` : ""}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-brand">{gbp(c.pricePence)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    ) : null}
    </div>
  );
}
