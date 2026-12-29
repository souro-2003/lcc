import Link from "next/link";
import { notFound } from "next/navigation";
import { admin } from "@/lib/api";
import type { SspRegistration } from "@/lib/types";
import DeleteEntryDialog from "@/components/DeleteEntryDialog";
import { deleteSsp, emailSsp, purgeSsp, restoreSsp, updateSsp } from "@/lib/actions/admin";
import { ENGLISH, isRefresher, READINESS, SSP_DELIVERY, SSP_LABELS, SSP_PUBLICATION, SSP_STATUS, ukDate } from "@/lib/ssp";
import { ENGLISH_KEY } from "@/lib/ssp-key";

const when = (d: string) => new Date(d).toLocaleString("en-GB", { timeZone: "Europe/London", dateStyle: "long", timeStyle: "short" });
const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function Section({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
  return (
    <section className="card p-0">
      <h2 className="border-b border-line bg-[#f5f8fa] px-5 py-3 text-sm font-semibold uppercase tracking-wide text-navy">{title}</h2>
      <dl className="divide-y divide-line">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-1 px-5 py-3 text-sm sm:grid-cols-[260px_1fr] sm:gap-4">
            <dt className="font-semibold text-navy">{k}</dt>
            <dd className="whitespace-pre-line break-words text-ink/85">{v === "" || v == null ? <span className="text-ink/40">Not given</span> : v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default async function SspDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; restored?: string; emailed?: string; mailerror?: string }>;
}) {
  const { id } = await params;
  const { saved, restored, emailed, mailerror } = await searchParams;
  const r = await admin<SspRegistration | null>(`/admin/ssp/${encodeURIComponent(id)}`);
  if (!r) notFound();
  const a = (r.answers ?? {}) as Record<string, unknown>;
  const s = (k: string) => (typeof a[k] === "string" ? (a[k] as string) : "");
  const L = (map: string, v: string) => SSP_LABELS[map]?.[v] ?? v;
  const name = [r.firstName, r.middleName, r.lastName].filter(Boolean).join(" ");
  const newForm = !!r.schemaVersion;
  const readiness = Array.isArray(a.readiness) ? (a.readiness as string[]) : [];
  const english = Array.isArray(a.english) ? (a.english as string[]) : [];
  const deleted = !!r.deletedAt;

  return (
    <div className="space-y-6">
      <Link href={deleted ? "/admin/ssp?view=deleted" : "/admin/ssp"} className="text-sm font-semibold text-brand">
        Back to {deleted ? "Deleted entries" : "SSP Registration"}
      </Link>

      <div className="flex flex-wrap items-start gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-navy">{name}</h1>
          <p className="mt-1 text-sm text-ink/65">
            <span className="font-mono font-semibold text-navy">{r.ref}</span>, submitted {when(r.createdAt)} (UK time), {r.courseTitle}, {SSP_DELIVERY[r.deliveryMethod]}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <a href={`/admin/ssp-pdf/${r.id}?download=1`} className="btn">Download registration PDF</a>
          <a href={`/admin/ssp-pdf/${r.id}`} target="_blank" className="btn-outline">View PDF</a>
        </div>
      </div>

      {deleted ? (
        <div className="flex flex-wrap items-center gap-3 border-l-4 border-error bg-error/[0.06] p-4 text-sm">
          <span className="font-semibold text-error">This entry is in Deleted entries (since {when(r.deletedAt!)}).</span>
          <form action={restoreSsp} className="ml-auto">
            <input type="hidden" name="id" value={r.id} />
            <button className="btn-outline btn-sm">Restore</button>
          </form>
        </div>
      ) : null}
      {saved ? <p className="bg-teal/15 p-3 text-sm text-navy">Saved.</p> : null}
      {restored ? <p className="bg-teal/15 p-3 text-sm text-navy">The entry was restored.</p> : null}
      {emailed ? <p className="bg-teal/15 p-3 text-sm text-navy">The confirmation email was sent to {r.email}.</p> : null}
      {mailerror ? <p className="bg-error/10 p-3 text-sm text-error">{mailerror}</p> : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6">
          <Section
            title="Candidate and course details"
            rows={[
              ["Course", r.courseTitle],
              ["Delivery method", SSP_DELIVERY[r.deliveryMethod] ?? r.deliveryMethod],
              ["First name", r.firstName],
              ["Middle name", r.middleName],
              ["Last name", r.lastName],
              ["Date of birth", ukDate(r.dateOfBirth)],
              ["Individual email address", <a key="e" href={`mailto:${r.email}`} className="link">{r.email}</a>],
              ["Mobile phone number", <a key="p" href={`tel:${r.phone.replace(/\s/g, "")}`} className="link">{r.phone}</a>],
              ["Address", [r.address1, r.address2, r.city, r.county].filter(Boolean).join(", ")],
              ["Postcode", r.postcode],
              ["Country", r.country],
              ["Publication preference", SSP_PUBLICATION[r.publication] ?? r.publication],
            ]}
          />

          {newForm ? (
            <>
              <Section
                title="Identity and experience"
                rows={[
                  ["National Insurance Number", s("niNumber")],
                  ["CSCS Registration Number", s("cscsNumber")],
                  ["ID type", L("idType", s("idType"))],
                  ["Current job title", s("jobTitle")],
                  ["Supervisory or management experience", L("yesNo", s("supervisoryExperience"))],
                  ["Years of experience", s("yearsExperience")],
                  ["Three supervisory or management responsibilities", s("responsibilities")],
                  ["Previous certificate details", isRefresher(r.courseTitle) ? s("previousCertificate") : "Not applicable"],
                ]}
              />
              <Section
                title="Course readiness and support"
                rows={[
                  ...READINESS.map((q, i) => [q, L("yesNoNa", readiness[i] ?? "")] as [string, string]),
                  ["Physically located in Great Britain for remote training?", L("gbLocation", s("gbLocation"))],
                  ...(s("gbLocation") === "NO"
                    ? ([
                        ["Country if not in Great Britain", s("outsideCountry")],
                        ["GB construction employer or sponsor", s("sponsor")],
                        ["Intends to work within the GB construction industry", a.gbIntention === true ? "Yes" : "No"],
                      ] as [string, string][])
                    : []),
                  ["Requires reasonable adjustments?", L("yesNo", s("adjustments"))],
                  ...(s("adjustments") === "YES" ? ([["Adjustment details", s("adjustmentDetails")]] as [string, string][]) : []),
                ]}
              />
              <Section
                title="English initial assessment (staff only answer key)"
                rows={ENGLISH.map((e, i) => {
                  const ans = english[i] ?? "";
                  const key = ENGLISH_KEY[i];
                  return [
                    `Q${i + 1}. ${e.q}`,
                    <span key={i}>
                      {ans || <span className="text-ink/40">Not given</span>}
                      {key ? (
                        <span className={`ml-2 text-xs font-semibold ${ans === key ? "text-[#2f7d5b]" : "text-error"}`}>
                          {ans === key ? "Matches answer key" : `Answer key: ${key}`}
                        </span>
                      ) : (
                        <span className="ml-2 text-xs text-ink/50">Review manually</span>
                      )}
                    </span>,
                  ];
                })}
              />
              <Section
                title="Declaration"
                rows={[
                  ["Declaration accepted", r.declarationAccepted ? `Yes, ${when(r.declaredAt ?? r.createdAt)} (UK time)` : "No"],
                  ["Declaration version", r.declarationVersion ?? ""],
                  ["Declaration text", r.declarationText ?? ""],
                  ["Form version", r.schemaVersion ?? ""],
                ]}
              />
            </>
          ) : (
            <p className="card text-sm text-ink/70">This entry was sent with the earlier, shorter form, so it has no identity, readiness or English answers.</p>
          )}
        </div>

        <div className="space-y-6">
          <section className="card space-y-3">
            <h2 className="font-semibold text-navy">Uploaded documents</h2>
            {r.documents?.length ? (
              r.documents.map((d) => (
                <div key={d.id} className="border border-line p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand">{SSP_LABELS.kind[d.kind] ?? d.kind}</p>
                  <p className="mt-1 break-all text-sm font-medium text-navy">{d.filename}</p>
                  <p className="text-xs text-ink/55">{d.mimeType === "application/pdf" ? "PDF" : d.mimeType.replace("image/", "").toUpperCase()}, {kb(d.size)}</p>
                  {d.mimeType.startsWith("image/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/admin/ssp-doc/${d.id}`} alt={`${SSP_LABELS.kind[d.kind]} preview`} className="mt-2 max-h-48 w-full border border-line object-contain" />
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a href={`/admin/ssp-doc/${d.id}?download=1`} className="btn btn-sm">Download original file</a>
                    <a href={`/admin/ssp-doc/${d.id}`} target="_blank" className="btn-outline btn-sm">Open</a>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-ink/60">No files.</p>
            )}
          </section>

          <form action={updateSsp} className="card space-y-4">
            <input type="hidden" name="id" value={r.id} />
            <h2 className="font-semibold text-navy">Staff</h2>
            <div>
              <label className="label" htmlFor="batch">Batch</label>
              <input id="batch" name="batch" defaultValue={r.batch ?? ""} className="input" placeholder="e.g. SSSTS Batch 12, 3 and 4 March 2027" />
            </div>
            <div>
              <label className="label" htmlFor="status">Review status</label>
              <select id="status" name="status" defaultValue={r.status} className="input">
                {Object.entries(SSP_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="contacted" defaultChecked={r.contacted} className="h-4 w-4 accent-[#0065bd]" />
              We have contacted this candidate
            </label>
            <div>
              <label className="label" htmlFor="adminNotes">Internal notes (never shown to the candidate)</label>
              <textarea id="adminNotes" name="adminNotes" defaultValue={r.adminNotes} rows={5} className="input" />
            </div>
            <button className="btn w-full">Save</button>
          </form>

          <form action={emailSsp} className="card space-y-2">
            <input type="hidden" name="id" value={r.id} />
            <h2 className="font-semibold text-navy">Confirmation email</h2>
            <p className="text-sm text-ink/65">
              {(r.audit ?? []).some((h) => h.action === "Email sent") ? "Sent. See History for when." : "Not sent yet."} It goes to {r.email}.
            </p>
            <button className="btn-outline btn-sm">Send it again</button>
          </form>

          <section className="card">
            <h2 className="font-semibold text-navy">History</h2>
            <ol className="mt-3 space-y-2 text-sm">
              {(r.audit ?? []).map((h) => (
                <li key={h.id} className="border-l-2 border-line pl-3">
                  <span className="font-semibold text-navy">{h.action}</span>
                  {h.detail ? <span className="text-ink/70">: {h.detail}</span> : null}
                  <span className="block text-xs text-ink/50">{when(h.createdAt)}</span>
                </li>
              ))}
              {!r.audit?.length ? <li className="text-ink/55">No history yet.</li> : null}
            </ol>
          </section>

          <div className="card">
            {deleted ? (
              <DeleteEntryDialog
                action={purgeSsp}
                id={r.id}
                name={name}
                reference={r.ref}
                label="Delete for good"
                title="Delete this entry for good?"
                body="This permanently removes this registration and its website-stored documents. It cannot be restored. Previously downloaded or separately exported copies will not be removed."
                confirm="Delete for good"
              />
            ) : (
              <DeleteEntryDialog action={deleteSsp} id={r.id} name={name} reference={r.ref} back="/admin/ssp" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
