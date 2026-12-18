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

const TYPE_STYLE: Record<string, string> = {
  CLASSROOM: "bg-amber-100 text-amber-800",
  ONLINE: "bg-sky-100 text-sky-800",
  SELF_PACED: "bg-emerald-100 text-emerald-800",
};

export default function CourseCard({ course }: { course: CardCourse }) {
  const deposit = course.allowPartial && course.depositPence > 0 && course.depositPence < course.pricePence;
  return (
    <article className="card flex flex-col overflow-hidden p-0">
      {course.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={course.imageUrl} alt="" className="h-40 w-full object-cover" />
      ) : null}
      <div className="flex flex-1 flex-col p-6">
        <span className={`badge self-start ${TYPE_STYLE[course.type] ?? "bg-slate-100 text-slate-700"}`}>
          {TYPE_LABEL[course.type] ?? course.type}
        </span>
        <h3 className="mt-3 text-lg font-semibold text-navy">{course.title}</h3>
        {course.summary ? <p className="mt-2 text-sm text-slate-600">{course.summary}</p> : null}
        <p className="mt-3 text-sm text-slate-500">
          {[course.duration, course.location].filter(Boolean).join(", ")}
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <p className="text-2xl font-bold text-navy">{gbp(course.pricePence)}</p>
            {deposit ? <p className="text-xs text-slate-500">or pay {gbp(course.depositPence)} deposit today</p> : null}
          </div>
          <Link href={`/book/${course.slug}`} className="btn">
            Book now
          </Link>
        </div>
      </div>
    </article>
  );
}
