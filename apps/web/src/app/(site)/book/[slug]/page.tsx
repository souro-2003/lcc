import type { Metadata } from "next";
import ZoomText from "@/components/ZoomText";
import { Suspense } from "react";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import { SITE_URL } from "@/lib/settings";
import { formatRow, upcoming } from "@/lib/dates";
import { notFound } from "next/navigation";
import { cached } from "@/lib/api";
import { getSite } from "@/lib/settings";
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
  const where = course.location ? ` ${course.location}.` : "";
  return {
    title: `${course.title} - Book Online from ${gbp(course.pricePence)}`,
    description: (course.summary || `${course.title}.`) + where + " Book in two minutes, no account needed.",
    alternates: { canonical: `/book/${course.slug}` },
    openGraph: course.imageUrl ? { images: [course.imageUrl] } : undefined,
  };
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [course, site] = await Promise.all([
    cached<Course | null>(`/public/courses/${encodeURIComponent(slug)}`, null, true),
    getSite(),
  ]);
  if (!course) notFound();

  const policies = site.pages.filter((p) => p.showAtBooking).map((p) => ({ slug: p.slug, title: p.title }));

  const dateRows = upcoming(course.dates);
  const dates = dateRows.map(formatRow);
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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={course.imageUrl} alt={course.title} fetchPriority="high" className="h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ backgroundImage: "linear-gradient(180deg, rgba(25,61,104,0) 50%, rgba(25,61,104,0.55) 100%)" }} />
      </div>
    ) : null}
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Course",
        name: course.title,
        description: course.summary || course.title,
        url: `${SITE_URL}/book/${course.slug}`,
        ...(course.imageUrl ? { image: course.imageUrl.startsWith("/") ? SITE_URL + course.imageUrl : course.imageUrl } : {}),
        provider: { "@type": "Organization", name: site.settings.siteName, sameAs: SITE_URL },
        offers: { "@type": "Offer", price: (course.pricePence / 100).toFixed(2), priceCurrency: "GBP", availability: "https://schema.org/InStock", category: "Paid", url: `${SITE_URL}/book/${course.slug}` },
        hasCourseInstance: {
          "@type": "CourseInstance",
          courseMode: course.type === "CLASSROOM" ? "Onsite" : "Online",
          ...(course.location ? { location: course.location } : {}),
          ...(course.duration ? { courseWorkload: course.duration } : {}),
          ...(dateRows[0]?.date ? { startDate: dateRows[0].date } : {}),
        },
      }}
    />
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

        <dl className="mt-6 border border-line bg-white">
          {shownFacts.map(([label, value], n) => (
            <div key={label + n} className="flex gap-4 border-b border-line px-4 py-3 text-[15px] last:border-0">
              <dt className="-my-3 -ml-4 w-44 shrink-0 bg-neutral/60 px-4 py-3 font-semibold text-navy">{label}</dt>
              <dd className="text-ink/80"><ZoomText text={value} /></dd>
            </div>
          ))}
        </dl>

        {dates.length ? (
          <div className="mt-6">
            <h2 className="text-lg font-semibold text-navy">Available dates</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {dates.map((d) => <li key={d} className="badge">{d}</li>)}
            </ul>
          </div>
        ) : null}

        {course.description ? (
          <div className="mt-6 border border-line bg-white p-6 text-[15px]">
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
            }}
            policies={policies}
          />
        </Suspense>
        <ul className="mt-4 grid gap-3 text-sm text-ink/80 sm:grid-cols-3">
          {site.settings.bookingPoints.split("\n").map((t) => t.trim()).filter(Boolean).map((t) => (
            <li key={t} className="flex items-center gap-2 border border-line bg-white px-3 py-2.5">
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
    </div>
  );
}
