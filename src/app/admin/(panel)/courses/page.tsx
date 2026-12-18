import Link from "next/link";
import { db } from "@/lib/db";
import { gbp, TYPE_LABEL } from "@/lib/pricing";

export default async function CoursesAdmin() {
  const courses = await db.course.findMany({
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    include: { _count: { select: { bookings: true } } },
  });
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy">Courses</h1>
        <Link href="/admin/courses/new" className="btn">Add a course</Link>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>{["Course", "Type", "Price", "Deposit", "Bookings", "On website", ""].map((h) => <th key={h} className="th">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {courses.map((c) => (
              <tr key={c.id}>
                <td className="td font-medium text-navy">{c.title}<span className="block text-xs font-normal text-slate-400">/book/{c.slug}</span></td>
                <td className="td">{TYPE_LABEL[c.type]}</td>
                <td className="td">{gbp(c.pricePence)}</td>
                <td className="td">{c.allowPartial && c.depositPence > 0 ? gbp(c.depositPence) : "Full payment only"}</td>
                <td className="td">{c._count.bookings}</td>
                <td className="td">{c.isActive ? "Yes" : "Hidden"}</td>
                <td className="td"><Link href={`/admin/courses/${c.id}`} className="btn-outline btn-sm">Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
