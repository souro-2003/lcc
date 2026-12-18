import { Suspense } from "react";
import { notFound } from "next/navigation";
import { cached } from "@/lib/api";
import { getSite } from "@/lib/settings";
import type { Course } from "@/lib/types";
import { gbp, TYPE_LABEL } from "@/lib/pricing";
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

  return (
    <div className="wrap grid gap-8 py-10 lg:grid-cols-5">
      <section className="lg:col-span-2">
        <span className="badge bg-brand-light text-brand">{TYPE_LABEL[course.type]}</span>
        <h1 className="mt-3 text-3xl font-bold text-navy">{course.title}</h1>
        <p className="mt-3 text-3xl font-bold text-brand">{gbp(course.pricePence)}</p>
        <dl className="mt-5 space-y-2 text-sm">
          {course.duration ? (
            <div className="flex gap-2"><dt className="w-20 font-semibold text-navy">Duration</dt><dd>{course.duration}</dd></div>
          ) : null}
          {course.location ? (
            <div className="flex gap-2"><dt className="w-20 font-semibold text-navy">Where</dt><dd>{course.location}</dd></div>
          ) : null}
        </dl>
        {course.description || course.summary ? (
          <div className="mt-6 text-sm">
            <RichText text={course.description || course.summary} />
          </div>
        ) : null}
      </section>

      <section className="lg:col-span-3">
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
  );
}
