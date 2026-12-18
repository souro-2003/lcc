import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { gbp, TYPE_LABEL } from "@/lib/pricing";
import BookingForm from "@/components/BookingForm";
import RichText from "@/components/RichText";

export default async function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ b?: string }>;
}) {
  const { slug } = await params;
  const { b } = await searchParams;
  const course = await db.course.findFirst({ where: { slug, isActive: true } });
  if (!course) notFound();

  const policies = await db.contentPage.findMany({
    where: { showAtBooking: true },
    orderBy: { title: "asc" },
    select: { slug: true, title: true },
  });

  // A link sent by the team (with ?b=...) lets a candidate carry on where they stopped.
  let resume: { bookingId: string; firstName: string } | null = null;
  if (b) {
    const existing = await db.booking.findFirst({
      where: { id: b, courseId: course.id, status: { in: ["LEAD", "UNPAID"] } },
    });
    if (existing) resume = { bookingId: existing.id, firstName: existing.firstName };
  }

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
        <BookingForm
          course={{
            id: course.id,
            title: course.title,
            pricePence: course.pricePence,
            allowPartial: course.allowPartial,
            depositPence: course.depositPence,
            dates,
          }}
          resume={resume}
          policies={policies}
        />
      </section>
    </div>
  );
}
