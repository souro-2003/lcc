import Link from "next/link";
import { admin } from "@/lib/api";
import type { SspRegistration } from "@/lib/types";
import AutoSubmitForm from "@/components/AutoSubmitForm";
import DeleteEntryDialog from "@/components/DeleteEntryDialog";
import RowMenu from "@/components/RowMenu";
import { BulkDeleteBar, SelectAll } from "@/components/BulkDelete";
import { deleteSsp, deleteSsps, purgeSsp, restoreSsp } from "@/lib/actions/admin";
import { SSP_COURSES, SSP_DELIVERY, SSP_STATUS } from "@/lib/ssp";

const FORM = "bulk-delete-ssp";
const KEYS = ["status", "course", "delivery", "batch", "from", "to", "q", "view"] as const;
type F = Partial<Record<(typeof KEYS)[number] | "deleted" | "purged" | "failed", string>>;
const qs = (f: F) => new URLSearchParams(KEYS.filter((k) => f[k]).map((k) => [k, f[k] as string])).toString();

const STATUS_STYLE: Record<string, string> = {
  NEW: "bg-error/10 text-error",
  REVIEWED: "bg-brand/10 text-brand",
  CONFIRMED: "bg-teal/20 text-navy",
  CANCELLED: "bg-neutral/60 text-ink/70",
};
const when = (d: string) => new Date(d).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const fullName = (r: SspRegistration) => [r.firstName, r.middleName, r.lastName].filter(Boolean).join(" ");

// SSP course pre-registrations sent from the website
export default async function SspAdmin({ searchParams }: { searchParams: Promise<F> }) {
  const f = await searchParams;
  const binView = f.view === "deleted";
  const query = qs(f);
  const apiQuery = new URLSearchParams(KEYS.filter((k) => f[k] && k !== "view").map((k) => [k, f[k] as string]));
  if (binView) apiQuery.set("deleted", "1");
  const [rows, batches] = await Promise.all([admin<SspRegistration[]>(`/admin/ssp?${apiQuery}`), admin<string[]>("/admin/ssp-batches").catch(() => [])]);
  const back = `/admin/ssp${query ? `?${query}` : ""}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-navy">{binView ? "Deleted SSP entries" : "SSP Registration"}</h1>
          <p className="text-sm text-ink/60">
            {binView ? "Entries moved here can be restored. Deleting here removes them for good." : "Course pre-registrations from the website form at /ssp-registration"}
          </p>
        </div>
        <div className="flex gap-2">
          {binView ? (
            <Link href="/admin/ssp" className="btn-outline">Back to entries</Link>
          ) : (
            <>
              <Link href="/admin/ssp?view=deleted" className="btn-outline">Deleted entries</Link>
              <a href={`/admin/export-ssp${query ? `?${query}` : ""}`} className="btn-outline">Download list (CSV)</a>
            </>
          )}
        </div>
      </div>

      {f.deleted ? <p className="bg-teal/15 p-3 text-sm text-navy">The entry was moved to Deleted entries. You can restore it from there.</p> : null}
      {f.purged ? <p className="bg-teal/15 p-3 text-sm text-navy">The entry was deleted for good.</p> : null}
      {f.failed ? <p className="bg-error/10 p-3 text-sm text-error">That did not work. Please try again.</p> : null}

      <AutoSubmitForm className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {binView ? <input type="hidden" name="view" value="deleted" /> : null}
        <div className="sm:col-span-2">
          <label className="label" htmlFor="s-q">Search</label>
          <input id="s-q" name="q" defaultValue={f.q ?? ""} placeholder="Candidate name, reference, email or phone" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="s-course">Course</label>
          <select id="s-course" name="course" defaultValue={f.course ?? ""} className="input">
            <option value="">All courses</option>
            {SSP_COURSES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="s-batch">Batch</label>
          <select id="s-batch" name="batch" defaultValue={f.batch ?? ""} className="input">
            <option value="">All batches</option>
            <option value="none">Not assigned yet</option>
            {batches.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="s-status">Review status</label>
          <select id="s-status" name="status" defaultValue={f.status ?? ""} className="input">
            <option value="">All</option>
            {Object.entries(SSP_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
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
          <label className="label" htmlFor="s-from">Sent from (UK date)</label>
          <input id="s-from" name="from" type="date" defaultValue={f.from ?? ""} className="input" />
        </div>
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="label" htmlFor="s-to">Sent to (UK date)</label>
            <input id="s-to" name="to" type="date" defaultValue={f.to ?? ""} className="input" />
          </div>
          {query && query !== "view=deleted" ? (
            <Link href={binView ? "/admin/ssp?view=deleted" : "/admin/ssp"} className="pb-3 text-sm font-semibold text-brand hover:underline">Clear</Link>
          ) : null}
        </div>
      </AutoSubmitForm>

      <p className="text-sm text-ink/70"><span className="font-semibold text-navy">{rows.length}</span> {binView ? "deleted " : ""}entr{rows.length === 1 ? "y" : "ies"}</p>

      {!binView ? <BulkDeleteBar formId={FORM} action={deleteSsps} back={back} noun="registration" soft /> : null}

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-[#f5f8fa] text-left text-xs font-semibold uppercase tracking-wide text-ink/60">
            <tr>
              {!binView ? <th className="w-10 px-4 py-3"><SelectAll formId={FORM} /></th> : null}
              {["Reference", "Submitted", "Candidate", "Course", "Delivery", "Batch", "Review", "PDF", ""].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line align-top">
                {!binView ? (
                  <td className="px-4 py-3">
                    <input type="checkbox" name="ids" value={r.id} form={FORM} aria-label={`Select ${fullName(r)}`} className="h-4 w-4 accent-[#0065bd]" />
                  </td>
                ) : null}
                <td className="px-4 py-3 font-mono text-xs font-semibold text-navy">{r.ref}</td>
                <td className="whitespace-nowrap px-4 py-3 text-ink/70">{when(r.createdAt)}</td>
                <td className="px-4 py-3">
                  <Link href={`/admin/ssp/${r.id}`} prefetch={false} className="font-semibold text-navy hover:text-brand">{fullName(r)}</Link>
                  <span className="block text-xs text-ink/55">{r.email}</span>
                </td>
                <td className="px-4 py-3">{r.courseTitle}</td>
                <td className="px-4 py-3">{SSP_DELIVERY[r.deliveryMethod] ?? r.deliveryMethod}</td>
                <td className="px-4 py-3">{r.batch || <span className="text-ink/45">Not assigned</span>}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${STATUS_STYLE[r.status] ?? ""}`}>{SSP_STATUS[r.status] ?? r.status}</span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs font-semibold text-[#2f7d5b]">Ready</span>
                  <span className="block text-xs text-ink/55">{r._count?.documents ?? 0} file{r._count?.documents === 1 ? "" : "s"}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <RowMenu label={`Actions for ${fullName(r)}`}>
                    <Link href={`/admin/ssp/${r.id}`} prefetch={false}>Open entry</Link>
                    <a href={`/admin/ssp-pdf/${r.id}?download=1`}>Download registration PDF</a>
                    {binView ? (
                      <>
                        <form action={restoreSsp}>
                          <input type="hidden" name="id" value={r.id} />
                          <button className="text-navy">Restore</button>
                        </form>
                        <div className="border-t border-line">
                          <DeleteEntryDialog
                            action={purgeSsp}
                            id={r.id}
                            name={fullName(r)}
                            reference={r.ref}
                            label="Delete for good"
                            title="Delete this entry for good?"
                            body="This permanently removes this registration and its website-stored documents. It cannot be restored. Previously downloaded or separately exported copies will not be removed."
                            confirm="Delete for good"
                            buttonClass="text-error"
                          />
                        </div>
                      </>
                    ) : (
                      <div className="border-t border-line">
                        <DeleteEntryDialog action={deleteSsp} id={r.id} name={fullName(r)} reference={r.ref} back={back} buttonClass="text-error" />
                      </div>
                    )}
                  </RowMenu>
                </td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={binView ? 9 : 10} className="px-4 py-10 text-center text-ink/60">
                  {binView ? "No deleted entries." : "No registrations found. The form is at /ssp-registration on the website."}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
