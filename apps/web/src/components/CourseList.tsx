"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CATEGORY_LABEL, TYPE_LABEL } from "@/lib/pricing";
import CourseCard, { type CardCourse } from "./CourseCard";

type Item = CardCourse & { id: string; category: string };
type Filter = { type: string | null; category: string | null; q: string };

const TYPES = ["CLASSROOM", "ONLINE", "SELF_PACED"];
const CATEGORIES = ["CITB", "CSCS", "NVQ", "FIRST_AID"];

function FromUrl({ courses }: { courses: Item[] }) {
  const p = useSearchParams();
  return <CourseList courses={courses} filter={{ type: p.get("type"), category: p.get("category"), q: p.get("q") ?? "" }} />;
}

// The whole list is already on the page, so switching filters is instant.
export default function CourseList({ courses, filter }: { courses: Item[]; filter?: Filter }) {
  if (!filter) return <FromUrl courses={courses} />;

  const type = TYPES.includes(filter.type ?? "") ? filter.type : null;
  const category = CATEGORIES.includes(filter.category ?? "") ? filter.category : null;
  const q = filter.q.trim().toLowerCase();
  const shown = courses.filter(
    (c) =>
      (!type || c.type === type) &&
      (!category || c.category === category) &&
      (!q || `${c.title} ${c.summary}`.toLowerCase().includes(q))
  );

  const href = (next: { type?: string | null; category?: string | null }) => {
    const params = new URLSearchParams();
    const t = next.type === undefined ? type : next.type;
    const c = next.category === undefined ? category : next.category;
    if (c) params.set("category", c);
    if (t) params.set("type", t);
    const s = params.toString();
    return s ? `/courses?${s}` : "/courses";
  };
  const tab = (on: boolean) =>
    `rounded-full px-5 py-2 text-sm font-semibold transition ${
      on ? "bg-brand text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-brand"
    }`;
  const heading = q
    ? `Search results for "${filter.q.trim()}"`
    : `${category ? CATEGORY_LABEL[category] + " " : type ? TYPE_LABEL[type] + " " : "All "}courses`;

  return (
    <>
      <h1 className="text-3xl font-bold text-navy">{heading}</h1>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href={href({ category: null })} className={tab(!category)}>All subjects</Link>
        {CATEGORIES.map((c) => (
          <Link key={c} href={href({ category: c })} className={tab(category === c)}>{CATEGORY_LABEL[c]}</Link>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={href({ type: null })} className={tab(!type)}>Any way of learning</Link>
        {TYPES.map((t) => (
          <Link key={t} href={href({ type: t })} className={tab(type === t)}>{TYPE_LABEL[t]}</Link>
        ))}
      </div>
      {shown.length ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c) => <CourseCard key={c.id} course={c} />)}
        </div>
      ) : (
        <p className="card mt-8 text-slate-600">No courses match right now. Please check back soon or call us.</p>
      )}
    </>
  );
}
