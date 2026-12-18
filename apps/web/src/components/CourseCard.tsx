import Link from "next/link";
import { gbp, savingPence, TYPE_LABEL } from "@/lib/pricing";
import { upcomingLabels } from "@/lib/dates";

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

export default function CourseCard({ course }: { course: CardCourse }) {
  const nextDate = upcomingLabels(course.dates ?? "")[0];
  const save = savingPence(course);
  const deposit = course.allowPartial && course.depositPence > 0 && course.depositPence < course.pricePence;
  return (
    <article className="card flex flex-col overflow-hidden border-t-4 border-t-teal p-0 transition-colors hover:border-brand">
      {course.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={course.imageUrl} alt={course.title} loading="lazy" decoding="async" className="w-full object-cover" style={{ aspectRatio: "16 / 5" }} />
      ) : null}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap gap-2">
          <span className="badge">{TYPE_LABEL[course.type] ?? course.type}</span>
          {save ? <span className="badge bg-error text-white">Save {gbp(save)}</span> : null}
          {deposit ? <span className="badge bg-error/10 text-error">Deposit available</span> : null}
        </div>
        <h3 className="mt-3 text-lg font-semibold text-navy">{course.title}</h3>
        {course.summary ? <p className="mt-2 text-sm text-ink/70">{course.summary}</p> : null}
        <p className="mt-3 text-sm text-ink/60">
          {[course.duration, course.location].filter(Boolean).join(", ")}
        </p>
        {nextDate ? <p className="mt-1 text-sm font-semibold text-navy">Next date: {nextDate}</p> : null}
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <p className="flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-navy">{gbp(course.pricePence)}</span>
              {save ? <s className="text-sm text-ink/50">{gbp(course.wasPricePence ?? 0)}</s> : null}
            </p>
            {deposit ? <p className="text-xs font-semibold text-error">or pay {gbp(course.depositPence)} deposit today</p> : null}
          </div>
          <Link href={`/book/${course.slug}`} className="btn">
            Book now
          </Link>
        </div>
      </div>
    </article>
  );
}
