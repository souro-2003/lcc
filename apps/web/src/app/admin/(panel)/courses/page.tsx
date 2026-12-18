import Link from "next/link";
import { admin } from "@/lib/api";
import type { Course } from "@/lib/types";
import { CATEGORY_LABEL, gbp, TYPE_LABEL } from "@/lib/pricing";

export default async function CoursesAdmin() {
  const courses = await admin<Course[]>("/admin/courses");
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-navy">Courses</h1>
        <Link href="/admin/courses/new" className="btn">Add a course</Link>
      </div>
      <div className="overflow-x-auto border border-line bg-white">
        <table className="min-w-full divide-y divide-line">
          <thead className="bg-[#f5f8fa]">
            <tr>{["Course", "Menu group", "Type", "Price", "Deposit", "Bookings", "On website", ""].map((h) => <th key={h} className="th">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {courses.map((c) => (
              <tr key={c.id}>
                <td className="td font-medium text-navy">{c.title}<span className="block text-xs font-normal text-ink/50">/book/{c.slug}</span></td>
                <td className="td">{CATEGORY_LABEL[c.category] ?? c.category}</td>
                <td className="td">{TYPE_LABEL[c.type]}</td>
                <td className="td">{gbp(c.pricePence)}{c.wasPricePence ? <span className="block text-xs font-semibold text-error">Offer, normally {gbp(c.wasPricePence)}</span> : null}</td>
                <td className="td">{c.allowPartial && c.depositPence > 0 ? gbp(c.depositPence) : "Full payment only"}</td>
                <td className="td">{c._count?.bookings ?? 0}</td>
                <td className="td">{c.isActive ? "Yes" : "Hidden"}</td>
                <td className="td"><Link href={`/admin/courses/${c.id}`} prefetch={false} className="btn-outline btn-sm">Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
