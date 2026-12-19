import { admin } from "@/lib/api";
import { getSite } from "@/lib/settings";
import { gbp, STATUS_LABEL } from "@/lib/pricing";
import type { Booking } from "@/lib/types";
import PrintBar from "@/components/PrintBar";
import { filterQuery, STATUS_OPTIONS, type BookingFilterValues } from "@/lib/bookingFilters";

export const metadata = { title: "Bookings list", robots: { index: false } };

// The filtered bookings list as a landscape A4 sheet, for a register or a printed record
export default async function PrintBookings({ searchParams }: { searchParams: Promise<BookingFilterValues> }) {
  const f = await searchParams;
  const query = filterQuery(f);
  const [rows, site] = await Promise.all([admin<Booking[]>(`/admin/bookings?${query}`), getSite()]);
  const now = new Date().toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
  const status = STATUS_OPTIONS.find(([v]) => v === (f.filter ?? "all"))?.[1] ?? "All statuses";
  const filters = [
    status,
    f.from || f.to ? `booked ${f.from ?? "start"} to ${f.to ?? "today"}` : "",
    f.q ? `search "${f.q}"` : "",
  ].filter(Boolean).join(", ");
  const paid = rows.reduce((sum, b) => sum + b.amountPaidPence, 0);
  const owed = rows.reduce((sum, b) => sum + (b.status === "CANCELLED" ? 0 : Math.max(0, b.totalPence - b.amountPaidPence)), 0);

  return (
    <>
      <PrintBar back={`/admin/bookings${query ? `?${query}` : ""}`} label={`${rows.length} booking${rows.length === 1 ? "" : "s"}.`} />
      <main className="sheet sheet-landscape mx-auto my-6 bg-white p-[10mm] shadow-[0_10px_30px_rgba(25,61,104,0.12)] print:my-0 print:p-0 print:shadow-none">
        <header className="flex items-end justify-between border-b-2 border-navy pb-3">
          <div>
            <p className="text-[18px] font-bold text-navy">{site.settings.siteName}: bookings</p>
            <p className="text-[11.5px] text-ink/70">{filters}</p>
          </div>
          <p className="text-right text-[11.5px] text-ink/70">Printed {now} (UK time)<br />{rows.length} booking{rows.length === 1 ? "" : "s"}, paid {gbp(paid)}, still to pay {gbp(owed)}</p>
        </header>
        <table className="mt-3 w-full border-collapse text-[11px]">
          <thead>
            <tr className="print-color bg-navy text-left text-white">
              {["Booked", "Ref", "Name", "Mobile", "Email", "Course", "Chosen date", "Status", "Total", "Paid", "Balance", "Signature"].map((h) => (
                <th key={h} className="px-2 py-1.5 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((b, i) => (
              <tr key={b.id} className={`break-inside-avoid border-b border-line ${i % 2 ? "print-color bg-[#f5f8fa]" : ""}`}>
                <td className="px-2 py-1.5 whitespace-nowrap">{new Date(b.createdAt).toLocaleDateString("en-GB", { timeZone: "Europe/London" })}</td>
                <td className="px-2 py-1.5 font-semibold text-navy">{b.ref}</td>
                <td className="px-2 py-1.5">{b.firstName} {b.lastName}</td>
                <td className="px-2 py-1.5 whitespace-nowrap">{b.phone}</td>
                <td className="px-2 py-1.5">{b.email}</td>
                <td className="px-2 py-1.5">{b.course.title}</td>
                <td className="px-2 py-1.5">{b.preferredDate}</td>
                <td className="px-2 py-1.5">{STATUS_LABEL[b.status] ?? b.status}</td>
                <td className="px-2 py-1.5 whitespace-nowrap">{gbp(b.totalPence)}</td>
                <td className="px-2 py-1.5 whitespace-nowrap">{gbp(b.amountPaidPence)}</td>
                <td className="px-2 py-1.5 whitespace-nowrap">{gbp(b.status === "CANCELLED" ? 0 : Math.max(0, b.totalPence - b.amountPaidPence))}</td>
                <td className="w-[90px] px-2 py-1.5" />
              </tr>
            ))}
            {!rows.length ? (
              <tr><td colSpan={12} className="px-2 py-6 text-center text-ink/60">No bookings match these filters.</td></tr>
            ) : null}
          </tbody>
        </table>
      </main>
    </>
  );
}
