import Link from "next/link";
import { notFound } from "next/navigation";
import { admin } from "@/lib/api";
import type { SspRegistration } from "@/lib/types";
import { deleteSsp, updateSsp } from "@/lib/actions/admin";
import { SSP_DELIVERY, SSP_PUBLICATION, SSP_STATUS, ukDate } from "@/lib/ssp";

export default async function SspDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const { saved } = await searchParams;
  const r = await admin<SspRegistration | null>(`/admin/ssp/${encodeURIComponent(id)}`);
  if (!r) notFound();
  const rows: [string, React.ReactNode][] = [
    ["Reference", r.ref],
    ["Sent", new Date(r.createdAt).toLocaleString("en-GB", { timeZone: "Europe/London", dateStyle: "long", timeStyle: "short" }) + " (UK time)"],
    ["Course", r.courseTitle],
    ["Delivery method", SSP_DELIVERY[r.deliveryMethod]],
    ["Full name", [r.firstName, r.middleName, r.lastName].filter(Boolean).join(" ")],
    ["Date of birth", ukDate(r.dateOfBirth)],
    ["Email", <a key="e" href={`mailto:${r.email}`} className="link">{r.email}</a>],
    ["Mobile", <a key="p" href={`tel:${r.phone.replace(/\s/g, "")}`} className="link">{r.phone}</a>],
    ["Address", [r.address1, r.address2, r.city, r.county, r.postcode, r.country].filter(Boolean).join(", ")],
    ["Certificate", SSP_PUBLICATION[r.publication]],
  ];
  return (
    <div className="space-y-6">
      <Link href="/admin/ssp" className="text-sm font-semibold text-brand">Back to SSP Registration</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold text-navy">{r.firstName} {r.lastName}</h1>
        <span className="badge">{SSP_STATUS[r.status]}</span>
        <a href={`/admin/print/ssp/${r.id}`} target="_blank" className="btn-outline btn-sm ml-auto">Print or save form as PDF</a>
      </div>
      {saved ? <p className="bg-teal/15 p-3 text-sm text-navy">Saved.</p> : null}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <dl className="card divide-y divide-line p-0">
          {rows.map(([k, val]) => (
            <div key={k} className="grid grid-cols-[170px_1fr] gap-3 px-5 py-3 text-sm">
              <dt className="font-semibold text-navy">{k}</dt>
              <dd className="text-ink/80">{val}</dd>
            </div>
          ))}
        </dl>
        <div className="space-y-6">
          <form action={updateSsp} className="card space-y-4">
            <input type="hidden" name="id" value={r.id} />
            <div>
              <label className="label" htmlFor="status">Status</label>
              <select id="status" name="status" defaultValue={r.status} className="input">
                {Object.entries(SSP_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="contacted" defaultChecked={r.contacted} className="h-4 w-4" />
              We have contacted this candidate
            </label>
            <div>
              <label className="label" htmlFor="adminNotes">Notes (only staff see these)</label>
              <textarea id="adminNotes" name="adminNotes" defaultValue={r.adminNotes} rows={5} className="input" />
            </div>
            <button className="btn">Save</button>
          </form>
          <form action={deleteSsp}>
            <input type="hidden" name="id" value={r.id} />
            <button className="text-sm font-semibold text-error hover:underline">Delete this registration</button>
          </form>
        </div>
      </div>
    </div>
  );
}
