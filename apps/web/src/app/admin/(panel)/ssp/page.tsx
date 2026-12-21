import Link from "next/link";
import { admin } from "@/lib/api";
import type { SspRegistration } from "@/lib/types";
import AutoSubmitForm from "@/components/AutoSubmitForm";
import ConfirmButton from "@/components/ConfirmButton";
import { BulkDeleteBar, SelectAll } from "@/components/BulkDelete";
import { deleteSsp, deleteSsps } from "@/lib/actions/admin";

const FORM = "bulk-delete-ssp";
import { SSP_DELIVERY, SSP_STATUS, ukDate } from "@/lib/ssp";

const KEYS = ["status", "course", "delivery", "contacted", "from", "to", "q"] as const;
type F = Partial<Record<(typeof KEYS)[number], string>>;
const qs = (f: F) => new URLSearchParams(KEYS.filter((k) => f[k]).map((k) => [k, f[k] as string])).toString();

const STATUS_STYLE: Record<string, string> = {
  NEW: "bg-error/10 text-error",
  CONFIRMED: "bg-teal/20 text-navy",
  CANCELLED: "bg-neutral/60 text-ink/70",
};

// SSP Registration forms sent from the website
export default async function SspAdmin({ searchParams }: { searchParams: Promise<F> }) {
  const f = await searchParams;
  const query = qs(f);
  const [rows, courses] = await Promise.all([admin<SspRegistration[]>(`/admin/ssp?${query}`), admin<{ id: string; title: string }[]>("/public/ssp/courses")]);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-navy">SSP Registration</h1>
          <p className="text-sm text-ink/60">CITB Site Safety Plus pre-registrations from the website form at /ssp-registration</p>
        </div>
        <a href={`/admin/export-ssp${query ? `?${query}` : ""}`} className="btn-outline">Download list (CSV)</a>
      </div>

      <AutoSubmitForm className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label" htmlFor="s-status">Status</label>
          <select id="s-status" name="status" defaultValue={f.status ?? ""} className="input">
            <option value="">All</option>
            {Object.entries(SSP_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="s-course">Course</label>
          <select id="s-course" name="course" defaultValue={f.course ?? ""} className="input">
            <option value="">All courses</option>
            {courses.map((c) => <option key={c.id} value={c.title}>{c.title}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="s-delivery">Delivery</label>
          <select id="s-delivery" name="delivery" defaultValue={f.delivery ?? ""} className="input">
            <option value="">Any</option>
            {Object.entries(SSP_DELIVERY).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="s-contacted">Followed up</label>
          <select id="s-contacted" name="contacted" defaultValue={f.contacted ?? ""} className="input">
            <option value="">Any</option>
            <option value="no">Not yet contacted</option>
            <option value="yes">Contacted</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="s-from">Sent from (UK date)</label>
          <input id="s-from" name="from" type="date" defaultValue={f.from ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="s-to">Sent to (UK date)</label>
          <input id="s-to" name="to" type="date" defaultValue={f.to ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="s-q">Search</label>
          <input id="s-q" name="q" defaultValue={f.q ?? ""} placeholder="Name, email, phone, postcode, ref" className="input" />
        </div>
        <div className="flex items-end gap-3">
          <button className="btn flex-1">Apply</button>
          {query ? <Link href="/admin/ssp" className="text-sm font-semibold text-brand hover:underline">Clear</Link> : null}
        </div>
      </AutoSubmitForm>

      <p className="text-sm text-ink/70"><span className="font-semibold text-navy">{rows.length}</span> registration{rows.length === 1 ? "" : "s"}</p>

      <BulkDeleteBar formId={FORM} action={deleteSsps} back={`/admin/ssp${query ? `?${query}` : ""}`} noun="registration" />

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-[#f5f8fa] text-left text-xs font-semibold uppercase tracking-wide text-ink/60">
            <tr>
              <th className="w-10 px-4 py-3"><SelectAll formId={FORM} /></th>
              {["Sent", "Candidate", "Course", "Delivery", "Contact", "Postcode", "Status", ""].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line align-top">
                <td className="px-4 py-3">
                  <input type="checkbox" name="ids" value={r.id} form={FORM} aria-label={`Select ${r.firstName} ${r.lastName}`} className="h-4 w-4 accent-[#0065bd]" />
                </td>
                <td className="px-4 py-3 text-ink/70">{new Date(r.createdAt).toLocaleDateString("en-GB", { timeZone: "Europe/London" })}</td>
                <td className="px-4 py-3">
                  <span className="font-semibold text-navy">{r.firstName} {r.lastName}</span>
                  <span className="block text-xs text-ink/50">{r.ref}, born {ukDate(r.dateOfBirth)}</span>
                </td>
                <td className="px-4 py-3">{r.courseTitle}</td>
                <td className="px-4 py-3">{SSP_DELIVERY[r.deliveryMethod]}</td>
                <td className="px-4 py-3"><a href={`mailto:${r.email}`} className="link">{r.email}</a><span className="block text-ink/70">{r.phone}</span></td>
                <td className="px-4 py-3">{r.postcode}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${STATUS_STYLE[r.status]}`}>{SSP_STATUS[r.status]}</span>
                  {r.contacted ? <span className="mt-1 block text-xs text-ink/60">Contacted</span> : null}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <Link href={`/admin/ssp/${r.id}`} prefetch={false} className="btn-outline btn-sm">Open</Link>
                    <a href={`/admin/print/ssp/${r.id}`} target="_blank" className="btn-outline btn-sm">PDF</a>
                    <form action={deleteSsp}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="back" value={`/admin/ssp${query ? `?${query}` : ""}`} />
                      <ConfirmButton message={`Delete the registration for ${r.firstName} ${r.lastName} (${r.ref}) for good? This cannot be undone.`} className="btn-outline btn-sm border-error/40 text-error hover:bg-error/5">
                        Delete
                      </ConfirmButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {!rows.length ? (
              <tr><td colSpan={8} className="px-4 py-10 text-center text-ink/60">No registrations yet. The form is at /ssp-registration on the website.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
