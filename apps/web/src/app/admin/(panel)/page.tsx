import Link from "next/link";
import { admin } from "@/lib/api";
import type { Booking } from "@/lib/types";
import { gbp } from "@/lib/pricing";
import BookingTable from "@/components/BookingTable";

export default async function Dashboard() {
  const d = await admin<{
    unpaid: number;
    partial: number;
    paid: number;
    moneyPence: number;
    courses: number;
    followUp: Booking[];
  }>("/admin/dashboard");
  const { unpaid, partial, paid, courses, followUp } = d;

  const cards = [
    ["Unpaid, need follow up", String(unpaid), "/admin/bookings?filter=unpaid"],
    ["Part paid", String(partial), "/admin/bookings?filter=partial"],
    ["Paid in full", String(paid), "/admin/bookings?filter=paid"],
    ["Money received", gbp(d.moneyPence), "/admin/bookings"],
    ["Live courses", String(courses), "/admin/courses"],
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold text-navy">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(([label, value, href]) => (
          <Link key={label} href={href} className="card transition hover:border-brand">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-3xl font-semibold text-navy">{value}</p>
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
