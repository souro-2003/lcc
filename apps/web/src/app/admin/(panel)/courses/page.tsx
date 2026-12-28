import Link from "next/link";
import { admin } from "@/lib/api";
import type { Course } from "@/lib/types";
import { CATEGORY_LABEL, gbp, TYPE_LABEL } from "@/lib/pricing";
import { deleteCourse } from "@/lib/actions/admin";
import ConfirmButton from "@/components/ConfirmButton";
import RowMenu from "@/components/RowMenu";

export default async function CoursesAdmin({ searchParams }: { searchParams: Promise<{ done?: string; error?: string }> }) {
  const { done, error } = await searchParams;
  const courses = await admin<Course[]>("/admin/courses");
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-navy">Courses</h1>
        <Link href="/admin/courses/new" className="btn">Add a course</Link>
      </div>
      {done === "delete" ? <p className="bg-teal/15 p-3 text-sm text-navy">Course deleted.</p> : null}
      {done === "hide" ? <p className="bg-teal/15 p-3 text-sm text-navy">Course hidden from the website. Its bookings are kept. Open it and tick "Show this course on the website" to bring it back.</p> : null}
      {error ? <p className="bg-error/10 p-3 text-sm text-error">{error}</p> : null}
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
                <td className="td w-12 text-right">
                  <RowMenu label={`Actions for ${c.title}`}>
                    <Link href={`/admin/courses/${c.id}`} prefetch={false}>Edit</Link>
                    <a href={`/book/${c.slug}`} target="_blank">View on website</a>
                    <CourseDelete course={c} />
                  </RowMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Delete straight away when nobody has booked. With bookings: hide it (keeps the bookings), or delete it with its bookings.
function CourseDelete({ course: c }: { course: Course }) {
  const n = c._count?.bookings ?? 0;
  const paid = c.paidBookings ?? 0;
  const form = (mode: string, bookings: boolean, label: string, message: string, cls: string) => (
    <form action={deleteCourse}>
      <input type="hidden" name="id" value={c.id} />
      <input type="hidden" name="mode" value={mode} />
      {bookings ? <input type="hidden" name="bookings" value="delete" /> : null}
      <ConfirmButton message={message} className={cls}>{label}</ConfirmButton>
    </form>
  );
  if (n === 0) return form("delete", false, "Delete", `Delete "${c.title}"? This cannot be undone.`, "border-t border-line text-error");
  return (
    <>
      {c.isActive ? form("hide", false, "Hide from website", `Hide "${c.title}" from the website? Its ${n} booking${n === 1 ? "" : "s"} are kept.`, "text-navy") : null}
      {form(
        "delete",
        true,
        "Delete",
        `Delete "${c.title}" and its ${n} booking${n === 1 ? "" : "s"}?` +
          (paid ? ` ${paid} of them ${paid === 1 ? "has" : "have"} payments, and those payment records will be deleted too.` : "") +
          " This cannot be undone.",
        "border-t border-line text-error"
      )}
    </>
  );
}
