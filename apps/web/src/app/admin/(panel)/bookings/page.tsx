import Link from "next/link";
import { admin } from "@/lib/api";
import type { Booking, Course } from "@/lib/types";
import BookingTable from "@/components/BookingTable";
import AutoSubmitForm from "@/components/AutoSubmitForm";
import { filterQuery, STATUS_OPTIONS, type BookingFilterValues } from "@/lib/bookingFilters";
import { gbp } from "@/lib/pricing";
import { upcomingLabels } from "@/lib/dates";

export default async function BookingsPage({ searchParams }: { searchParams: Promise<BookingFilterValues> }) {
  const f = await searchParams;
  const query = filterQuery(f);
  const [rows, courses, picked] = await Promise.all([
    admin<Booking[]>(`/admin/bookings?${query}`),
    admin<Course[]>("/admin/courses"),
    f.course ? admin<Course | null>(`/admin/courses/${encodeURIComponent(f.course)}`).catch(() => null) : Promise.resolve(null),
  ]);
  // Dates of the chosen course: dates still to come and any date candidates already picked
  const dateOptions = picked ? Array.from(new Set([...upcomingLabels(picked.dates), ...Object.keys(picked.dateCounts ?? {}), ...(f.date ? [f.date] : [])])) : [];
  const active = query.length > 0;
  const paid = rows.reduce((sum, b) => sum + b.amountPaidPence, 0);
  const owed = rows.reduce((sum, b) => sum + (b.status === "CANCELLED" ? 0 : Math.max(0, b.totalPence - b.amountPaidPence)), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-navy">Bookings</h1>
        <div className="flex flex-wrap gap-2">
          <a href={`/admin/print/bookings${query ? `?${query}` : ""}`} target="_blank" className="btn-outline">
            Print or save list as PDF
          </a>
          <a href={`/admin/export${query ? `?${query}` : ""}`} className="btn-outline">
            Download list (CSV)
          </a>
        </div>
      </div>

      <AutoSubmitForm className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        <div className="xl:col-span-2">
          <label className="label" htmlFor="f-status">Status</label>
          <select id="f-status" name="filter" defaultValue={f.filter ?? "all"} className="input">
            {STATUS_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="xl:col-span-2">
          <label className="label" htmlFor="f-course">Course</label>
          <select id="f-course" name="course" defaultValue={f.course ?? ""} className="input">
            <option value="">All courses</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-type">Way of learning</label>
          <select id="f-type" name="type" defaultValue={f.type ?? ""} className="input">
            <option value="">Any</option>
            <option value="CLASSROOM">Classroom</option>
            <option value="ONLINE">Online</option>
            <option value="SELF_PACED">Self paced</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-pay">Payment choice</label>
          <select id="f-pay" name="pay" defaultValue={f.pay ?? ""} className="input">
            <option value="">Any</option>
            <option value="FULL">Full payment</option>
            <option value="PARTIAL">Deposit</option>
          </select>
        </div>
        <div className="xl:col-span-2">
          <label className="label" htmlFor="f-contacted">Followed up</label>
          <select id="f-contacted" name="contacted" defaultValue={f.contacted ?? ""} className="input">
            <option value="">Any</option>
            <option value="no">Not yet contacted</option>
            <option value="yes">Contacted</option>
          </select>
        </div>
        <div className="xl:col-span-2">
          <label className="label" htmlFor="f-from">Booked from (UK date)</label>
          <input id="f-from" name="from" type="date" defaultValue={f.from ?? ""} className="input" />
        </div>
        <div className="xl:col-span-2">
          <label className="label" htmlFor="f-to">Booked to (UK date)</label>
          <input id="f-to" name="to" type="date" defaultValue={f.to ?? ""} className="input" />
        </div>
        {picked ? (
          <div className="sm:col-span-2 xl:col-span-3">
            <label className="label" htmlFor="f-date">Course date</label>
            <select id="f-date" name="date" defaultValue={f.date ?? ""} className="input">
              <option value="">All dates</option>
              {dateOptions.map((d) => {
                const n = picked.dateCounts?.[d];
                return <option key={d} value={d}>{d}{n ? ` (${n.paid + n.unpaid})` : ""}</option>;
              })}
            </select>
          </div>
        ) : null}
        <div className="sm:col-span-2 xl:col-span-3">
          <label className="label" htmlFor="f-q">Search</label>
          <input id="f-q" name="q" defaultValue={f.q ?? ""} placeholder="Name, email, phone or reference" className="input" />
        </div>
        <div className="flex items-end gap-2 xl:col-span-1">
          <button className="btn w-full">Apply</button>
        </div>
        {active ? (
          <div className="flex items-end sm:col-span-2 lg:col-span-4 xl:col-span-8">
            <Link href="/admin/bookings" className="text-sm font-semibold text-brand hover:underline">Clear all filters</Link>
          </div>
        ) : null}
      </AutoSubmitForm>

      <p className="text-sm text-ink/70">
        <span className="font-semibold text-navy">{rows.length}</span> booking{rows.length === 1 ? "" : "s"}
        {", "}paid <span className="font-semibold text-navy">{gbp(paid)}</span>
        {", "}still to pay <span className="font-semibold text-error">{gbp(owed)}</span>
      </p>
      {f.filter === "unpaid" || f.filter === "lead" ? (
        <p className="text-sm text-ink/70">
          These candidates gave their details but have not paid. Form not finished means they left after step 1.
        </p>
      ) : null}
      <BookingTable rows={rows} back={`/admin/bookings${query ? `?${query}` : ""}`} />
    </div>
  );
}
