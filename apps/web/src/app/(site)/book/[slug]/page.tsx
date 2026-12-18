import { Suspense } from "react";
import { notFound } from "next/navigation";
import { cached } from "@/lib/api";
import { getSite } from "@/lib/settings";
import type { Course } from "@/lib/types";
import { CATEGORY_LABEL, gbp, TYPE_LABEL } from "@/lib/pricing";
import BookingForm from "@/components/BookingForm";
import RichText from "@/components/RichText";

export const revalidate = 60;

// Built on first visit, then served from cache.
export function generateStaticParams() {
  return [];
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [course, site] = await Promise.all([
    cached<Course | null>(`/public/courses/${encodeURIComponent(slug)}`, null, true),
    getSite(),
  ]);
  if (!course) notFound();

  const policies = site.pages.filter((p) => p.showAtBooking).map((p) => ({ slug: p.slug, title: p.title }));

  const dates = course.dates.split("\n").map((d) => d.trim()).filter(Boolean);
  const deposit = course.allowPartial && course.depositPence > 0 && course.depositPence < course.pricePence;

  // Key facts: the standard ones first, then every extra line the admin added as "Label | Value"
  const facts: [string, string][] = [
    ["Course type", TYPE_LABEL[course.type]],
    ["Duration", course.duration],
    ["Where", course.location],
    ["Price", gbp(course.pricePence)],
    ["Deposit", deposit ? `${gbp(course.depositPence)} today, the rest later` : ""],
    ...(course.details ?? "").split("\n").map((line): [string, string] => {
      const [label, ...rest] = line.split("|");
      return [label.trim(), rest.join("|").trim()];
    }),
  ];
  const shownFacts = facts.filter(([label, value]) => label && value);

  return (
    <div className="bg-soft">
    <div className="wrap grid gap-8 py-10 lg:grid-cols-2">
      <section>
        {course.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={course.imageUrl} alt="" className="mb-6 max-h-72 w-full object-cover" />
        ) : null}
        <div className="flex flex-wrap gap-2">
          <span className="badge">{CATEGORY_LABEL[course.category] ?? course.category}</span>
          <span className="badge">{TYPE_LABEL[course.type]}</span>
        </div>
        <h1 className="mt-4 text-3xl font-semibold text-navy sm:text-4xl">{course.title}</h1>
        {course.summary ? <p className="mt-3 text-lg text-ink/70">{course.summary}</p> : null}
        <p className="accent mt-4 text-3xl font-semibold text-brand">{gbp(course.pricePence)}</p>

        <dl className="mt-6 border border-line bg-white">
          {shownFacts.map(([label, value], n) => (
            <div key={label + n} className="flex gap-4 border-b border-line px-4 py-3 text-[15px] last:border-0">
              <dt className="-my-3 -ml-4 w-44 shrink-0 bg-neutral/60 px-4 py-3 font-semibold text-navy">{label}</dt>
              <dd className="text-ink/80">{value}</dd>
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

      <section className="lg:sticky lg:top-28 lg:self-start">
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
      </section>
    </div>
    </div>
  );
}
