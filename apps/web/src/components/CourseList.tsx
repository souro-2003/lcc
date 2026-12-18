"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { TYPE_LABEL } from "@/lib/pricing";
import CourseCard, { type CardCourse } from "./CourseCard";

const TYPES = ["CLASSROOM", "ONLINE", "SELF_PACED"];

function FromUrl({ courses }: { courses: (CardCourse & { id: string })[] }) {
  const type = useSearchParams().get("type");
  return <CourseList courses={courses} type={type} />;
}

// The whole list is already on the page, so switching type is instant.
export default function CourseList({
  courses,
  type,
}: {
  courses: (CardCourse & { id: string })[];
  type?: string | null;
}) {
  if (type === undefined) return <FromUrl courses={courses} />;

  const active = TYPES.includes(type ?? "") ? type : null;
  const shown = active ? courses.filter((c) => c.type === active) : courses;
  const tab = (on: boolean) =>
    `rounded-full px-5 py-2 text-sm font-semibold transition ${
      on ? "bg-brand text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-brand"
    }`;

  return (
    <>
      <h1 className="text-3xl font-bold text-navy">{active ? `${TYPE_LABEL[active]} courses` : "All courses"}</h1>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/courses" className={tab(!active)}>All</Link>
        {TYPES.map((t) => (
          <Link key={t} href={`/courses?type=${t}`} className={tab(active === t)}>{TYPE_LABEL[t]}</Link>
        ))}
      </div>
      {shown.length ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c) => <CourseCard key={c.id} course={c} />)}
        </div>
      ) : (
        <p className="card mt-8 text-slate-600">No courses of this type right now. Please check back soon or call us.</p>
      )}
    </>
  );
}
