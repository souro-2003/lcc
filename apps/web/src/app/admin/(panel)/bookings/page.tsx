import Link from "next/link";
import { admin } from "@/lib/api";
import type { Booking } from "@/lib/types";
import BookingTable from "@/components/BookingTable";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "unpaid", label: "Unpaid" },
  { key: "partial", label: "Part paid" },
  { key: "paid", label: "Paid" },
  { key: "cancelled", label: "Cancelled" },
];

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; q?: string }>;
}) {
  const { filter = "all", q = "" } = await searchParams;
  const rows = await admin<Booking[]>(`/admin/bookings?filter=${encodeURIComponent(filter)}&q=${encodeURIComponent(q)}`);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy">Bookings</h1>
        <a href={`/admin/export?filter=${filter}&q=${encodeURIComponent(q)}`} className="btn-outline">
          Download this list (CSV)
        </a>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/admin/bookings?filter=${f.key}`}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              filter === f.key ? "bg-brand text-white" : "border border-slate-300 bg-white text-slate-700"
            }`}
          >
            {f.label}
          </Link>
        ))}
        <form className="ml-auto flex gap-2">
          <input type="hidden" name="filter" value={filter} />
          <input name="q" defaultValue={q} placeholder="Search name, email, phone, ref" className="input w-64 py-2 text-sm" />
          <button className="btn-outline">Search</button>
        </form>
      </div>
      {filter === "unpaid" ? (
        <p className="text-sm text-slate-600">
          These candidates gave their details but have not paid. Form not finished means they left after step 1.
        </p>
      ) : null}
      <BookingTable rows={rows} />
    </div>
  );
}
