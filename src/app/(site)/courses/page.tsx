import Link from "next/link";
import { db } from "@/lib/db";
import { TYPE_LABEL } from "@/lib/pricing";
import CourseCard from "@/components/CourseCard";

const TYPES = ["CLASSROOM", "ONLINE", "SELF_PACED"] as const;

export default async function CoursesPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const active = TYPES.find((t) => t === type);
  const courses = await db.course.findMany({
    where: { isActive: true, ...(active ? { type: active } : {}) },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
  });

  const tab = (on: boolean) =>
    `rounded-full px-5 py-2 text-sm font-semibold transition ${
      on ? "bg-brand text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-brand"
    }`;

  return (
    <div className="wrap py-10">
      <h1 className="text-3xl font-bold text-navy">{active ? `${TYPE_LABEL[active]} courses` : "All courses"}</h1>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/courses" className={tab(!active)}>All</Link>
        {TYPES.map((t) => (
          <Link key={t} href={`/courses?type=${t}`} className={tab(active === t)}>{TYPE_LABEL[t]}</Link>
        ))}
      </div>
      {courses.length ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => <CourseCard key={c.id} course={c} />)}
        </div>
      ) : (
        <p className="card mt-8 text-slate-600">No courses of this type right now. Please check back soon or call us.</p>
      )}
    </div>
  );
}
