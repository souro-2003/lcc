import Link from "next/link";
import { db } from "@/lib/db";
import { gbp } from "@/lib/pricing";
import BookingTable from "@/components/BookingTable";

export default async function Dashboard() {
  const [unpaid, partial, paid, money, courses, followUp] = await Promise.all([
    db.booking.count({ where: { status: { in: ["LEAD", "UNPAID"] } } }),
    db.booking.count({ where: { status: "PARTIAL" } }),
    db.booking.count({ where: { status: "PAID" } }),
    db.booking.aggregate({ _sum: { amountPaidPence: true }, where: { status: { not: "CANCELLED" } } }),
    db.course.count({ where: { isActive: true } }),
    db.booking.findMany({
      where: { status: { in: ["LEAD", "UNPAID"] }, contacted: false },
      include: { course: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const cards = [
    ["Unpaid, need follow up", String(unpaid), "/admin/bookings?filter=unpaid"],
    ["Part paid", String(partial), "/admin/bookings?filter=partial"],
    ["Paid in full", String(paid), "/admin/bookings?filter=paid"],
    ["Money received", gbp(money._sum.amountPaidPence ?? 0), "/admin/bookings"],
    ["Live courses", String(courses), "/admin/courses"],
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-navy">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(([label, value, href]) => (
          <Link key={label} href={href} className="card transition hover:border-brand">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-3xl font-bold text-navy">{value}</p>
          </Link>
        ))}
      </div>
      <div>
        <h2 className="mb-3 text-lg font-semibold text-navy">Did not pay and not contacted yet</h2>
        <BookingTable rows={followUp} />
      </div>
    </div>
  );
}
