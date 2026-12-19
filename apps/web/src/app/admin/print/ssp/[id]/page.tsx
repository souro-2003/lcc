import { notFound } from "next/navigation";
import { admin } from "@/lib/api";
import { getSite } from "@/lib/settings";
import type { SspRegistration } from "@/lib/types";
import PrintBar from "@/components/PrintBar";
import { SSP_DELIVERY, SSP_PUBLICATION, SSP_STATUS, ukDate } from "@/lib/ssp";

export const metadata = { title: "SSP Registration form", robots: { index: false } };

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <tr className="border-b border-line">
      <th className="print-color w-[38%] bg-[#f5f8fa] px-3 py-[5px] text-left text-[12px] font-semibold text-navy">{label}</th>
      <td className="px-3 py-[5px] text-[12.5px] text-ink">{value || <span className="text-ink/40">Not given</span>}</td>
    </tr>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-3 break-inside-avoid">
      <h2 className="print-color border-l-4 border-brand bg-brand/[0.06] px-3 py-1 text-[12px] font-bold uppercase tracking-wide text-navy">{title}</h2>
      <table className="w-full border-x border-line"><tbody>{children}</tbody></table>
    </section>
  );
}

// One SSP Registration as a filled-in A4 form, ready to print, sign or save as PDF
export default async function PrintSsp({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [r, site] = await Promise.all([admin<SspRegistration | null>(`/admin/ssp/${encodeURIComponent(id)}`), getSite()]);
  if (!r) notFound();
  const s = site.settings;
  const sent = new Date(r.createdAt).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
  return (
    <>
      <PrintBar back={`/admin/ssp/${r.id}`} label={`SSP Registration ${r.ref}.`} />
      <main className="sheet mx-auto my-6 bg-white p-[14mm] shadow-[0_10px_30px_rgba(25,61,104,0.12)] print:my-0 print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-navy pb-3">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/lcc_logo.png" alt={s.siteName} className="print-color h-14 w-auto bg-navy px-3 py-2" />
            <div className="text-[11.5px] leading-snug text-ink/70">
              <p className="font-semibold text-navy">{s.siteName}</p>
              <p>{s.address}</p>
              <p>{[s.phone1, s.email].filter(Boolean).join("  |  ")}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[18px] font-bold leading-tight text-navy">Course Pre-Registration</p>
            <p className="text-[11.5px] text-ink/70">CITB Site Safety Plus</p>
            <p className="mt-1 text-[13px] font-semibold text-brand">Reference {r.ref}</p>
            <p className="text-[11.5px] text-ink/70">Sent {sent} (UK time)</p>
          </div>
        </header>

        <Section title="Candidate and course details">
          <Row label="Course" value={r.courseTitle} />
          <Row label="Delivery method" value={SSP_DELIVERY[r.deliveryMethod]} />
          <Row label="First name" value={r.firstName} />
          <Row label="Middle name" value={r.middleName} />
          <Row label="Last name" value={r.lastName} />
          <Row label="Date of birth" value={ukDate(r.dateOfBirth)} />
          <Row label="Individual email address" value={r.email} />
          <Row label="Mobile phone number" value={r.phone} />
        </Section>

        <Section title="Address">
          <Row label="Street address" value={r.address1} />
          <Row label="Street address line 2" value={r.address2} />
          <Row label="Town or city" value={r.city} />
          <Row label="County" value={r.county} />
          <Row label="Postcode" value={r.postcode} />
          <Row label="Country" value={r.country} />
        </Section>

        <Section title="Certificate">
          <Row label="Publication preference" value={SSP_PUBLICATION[r.publication]} />
        </Section>

        <Section title="Office use">
          <Row label="Status" value={SSP_STATUS[r.status]} />
          <Row label="Contacted" value={r.contacted ? "Yes" : "No"} />
          <Row label="Notes" value={r.adminNotes ? <span className="whitespace-pre-line">{r.adminNotes}</span> : ""} />
          <Row label="ID checked (type and number)" value={<span className="block h-5" />} />
          <Row label="CITB booking or delegate number" value={<span className="block h-5" />} />
        </Section>

        <section className="mt-5 grid grid-cols-2 gap-10 break-inside-avoid">
          {["Candidate signature", "Staff signature"].map((who) => (
            <div key={who}>
              <div className="h-10 border-b border-ink/60" />
              <div className="mt-1 flex justify-between text-[11.5px] text-ink/70"><span>{who}</span><span>Date ____ / ____ / ________</span></div>
            </div>
          ))}
        </section>
        <footer className="mt-4 border-t border-line pt-2 text-center text-[10.5px] text-ink/60">{s.companyLine}</footer>
      </main>
    </>
  );
}
