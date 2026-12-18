import Link from "next/link";
import { gbp, TYPE_LABEL } from "@/lib/pricing";

export type CardCourse = {
  slug: string;
  title: string;
  type: string;
  summary: string;
  duration: string;
  location: string;
  pricePence: number;
  allowPartial: boolean;
  depositPence: number;
  imageUrl: string;
};

export default function CourseCard({ course }: { course: CardCourse }) {
  const deposit = course.allowPartial && course.depositPence > 0 && course.depositPence < course.pricePence;
  return (
    <article className="card flex flex-col overflow-hidden border-t-4 border-t-teal p-0 transition-colors hover:border-brand">
      {course.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={course.imageUrl} alt="" className="h-40 w-full object-cover" />
      ) : null}
      <div className="flex flex-1 flex-col p-6">
        <span className="badge self-start">
          {TYPE_LABEL[course.type] ?? course.type}
        </span>
        <h3 className="mt-3 text-lg font-semibold text-navy">{course.title}</h3>
        {course.summary ? <p className="mt-2 text-sm text-ink/70">{course.summary}</p> : null}
        <p className="mt-3 text-sm text-ink/60">
          {[course.duration, course.location].filter(Boolean).join(", ")}
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <p className="text-2xl font-semibold text-navy">{gbp(course.pricePence)}</p>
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
