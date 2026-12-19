import Link from "next/link";
import { gbp, savingPence, TYPE_LABEL } from "@/lib/pricing";
import { upcomingLabels } from "@/lib/dates";
import ZoomText from "@/components/ZoomText";

export type CardCourse = {
  slug: string;
  title: string;
  type: string;
  summary: string;
  duration: string;
  location: string;
  pricePence: number;
  wasPricePence?: number;
  allowPartial: boolean;
  depositPence: number;
  imageUrl: string;
  dates?: string;
};

// Course card: lifts and zooms its banner on hover, with "View details" and "Book now".
export default function CourseCard({ course }: { course: CardCourse }) {
  const nextDate = upcomingLabels(course.dates ?? "")[0];
  const save = savingPence(course);
  const deposit = course.allowPartial && course.depositPence > 0 && course.depositPence < course.pricePence;
  const href = `/book/${course.slug}`;
  return (
    <article
      data-reveal
      className="group relative flex flex-col border border-line bg-white transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-[0_18px_40px_rgba(25,61,104,0.12)]"
    >
      <span className="absolute inset-x-0 top-0 z-10 h-1 bg-teal" aria-hidden="true">
        <span className="block h-full origin-left scale-x-0 bg-brand transition-transform duration-500 group-hover:scale-x-100" />
      </span>
      <Link href={href} tabIndex={-1} aria-hidden="true" className="block overflow-hidden bg-neutral/40" style={{ aspectRatio: "16 / 5" }}>
        {course.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={course.imageUrl} alt={course.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
        ) : (
          <span className="flex h-full items-center bg-gradient-to-r from-brand/10 to-teal/20 px-6 text-lg font-semibold text-navy/70">{TYPE_LABEL[course.type] ?? course.type} course</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap gap-2">
          <span className="badge">{TYPE_LABEL[course.type] ?? course.type}</span>
          {save ? <span className="badge bg-error text-white">Save {gbp(save)}</span> : null}
          {deposit ? <span className="badge bg-error/10 text-error">Deposit available</span> : null}
        </div>
        <h3 className="mt-3 text-lg font-semibold text-navy">
          <Link href={href} className="transition-colors hover:text-brand">{course.title}</Link>
        </h3>
        {course.summary ? <p className="mt-2 text-sm text-ink/70">{course.summary}</p> : null}
        {course.duration || course.location ? (
          <p className="mt-3 flex flex-wrap items-center gap-x-1.5 text-sm text-ink/60">
            {course.duration ? <span>{course.duration}{course.location ? "," : ""}</span> : null}
            {course.location ? <ZoomText text={course.location} /> : null}
          </p>
        ) : null}
        {nextDate ? <p className="mt-1 text-sm font-semibold text-navy">Next date: {nextDate}</p> : null}

        <div className="mt-auto pt-5">
          <p className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-navy">{gbp(course.pricePence)}</span>
            {save ? <s className="text-sm text-ink/50">{gbp(course.wasPricePence ?? 0)}</s> : null}
          </p>
          {deposit ? <p className="text-xs font-semibold text-error">or pay {gbp(course.depositPence)} deposit today</p> : null}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link href={href} className="btn-outline btn-sm group/v min-h-[44px] gap-2">
              View details
              <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform duration-300 group-hover/v:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>
            <Link href={`${href}#book`} className="btn btn-sm min-h-[44px]">Book now</Link>
          </div>
        </div>
      </div>
    </article>
  );
}
