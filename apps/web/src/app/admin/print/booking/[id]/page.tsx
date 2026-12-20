import { notFound } from "next/navigation";
import { admin } from "@/lib/api";
import { getSite } from "@/lib/settings";
import { gbp, STATUS_LABEL, TYPE_LABEL } from "@/lib/pricing";
import type { Booking, BookingDoc } from "@/lib/types";
import PrintBar from "@/components/PrintBar";
import HsePrint from "@/components/HsePrint";

export const metadata = { title: "Booking form", robots: { index: false } };

const ukDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });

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
      <table className="w-full border-x border-line">
        <tbody>{children}</tbody>
      </table>
    </section>
  );
}

// One booking as a filled-in A4 form, ready to print, sign or save as PDF
export default async function PrintBooking({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [b, site] = await Promise.all([admin<Booking | null>(`/admin/bookings/${encodeURIComponent(id)}`), getSite()]);
  if (!b) notFound();
  const s = site.settings;
  const balance = b.status === "CANCELLED" ? 0 : Math.max(0, b.totalPence - b.amountPaidPence);

  // The HS&E test has its own two page form, like the paper one
  if (b.course.formType === "HSE") {
    const docs = await admin<BookingDoc[]>(`/admin/bookings/${encodeURIComponent(id)}/docs`).catch(() => []);
    return (
      <>
        <PrintBar back={`/admin/bookings/${b.id}`} label={`HS&E Test booking ${b.ref}.`} />
        <HsePrint b={b} s={s} docs={docs} />
      </>
    );
  }

  return (
    <>
      <PrintBar back={`/admin/bookings/${b.id}`} label={`Booking ${b.ref}.`} />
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
            <p className="text-[20px] font-bold text-navy">Booking form</p>
            <p className="mt-1 text-[13px] font-semibold text-brand">Reference {b.ref}</p>
            <p className="text-[11.5px] text-ink/70">Booked {ukDateTime(b.createdAt)} (UK time)</p>
          </div>
        </header>

        <Section title="Candidate">
          <Row label="Full name" value={`${b.firstName} ${b.lastName}`} />
          <Row label="Email" value={b.email} />
          <Row label="Mobile" value={b.phone} />
          {b.cardType ? <Row label="CSCS card applied for" value={b.cardType} /> : null}
        </Section>

        <Section title="Course">
          <Row label="Course" value={b.course.title} />
          {b.course.type ? <Row label="Way of learning" value={TYPE_LABEL[b.course.type] ?? b.course.type} /> : null}
          {b.course.location ? <Row label="Where" value={b.course.location} /> : null}
          {b.course.duration ? <Row label="Duration" value={b.course.duration} /> : null}
          <Row label="Chosen date" value={b.preferredDate} />
        </Section>

        <Section title="Payment">
          <Row label="Course price" value={gbp(b.subtotalPence)} />
          {b.discountPence > 0 ? <Row label={`Discount${b.couponCode ? ` (code ${b.couponCode})` : ""}`} value={`minus ${gbp(b.discountPence)}`} /> : null}
          <Row label="Total" value={<b>{gbp(b.totalPence)}</b>} />
          <Row label="Payment choice" value={b.payOption === "PARTIAL" ? "Deposit now, balance later" : "Full payment"} />
          <Row label="Paid so far" value={gbp(b.amountPaidPence)} />
          <Row label="Balance to pay" value={<b className={balance > 0 ? "text-error" : ""}>{gbp(balance)}</b>} />
          <Row label="Status" value={STATUS_LABEL[b.status] ?? b.status} />
        </Section>

        <Section title="Agreements">
          <Row label="Accepted the terms and refund policy" value={b.acceptedTerms ? "Yes, when booking online" : "No"} />
          <Row label="Happy to receive news and offers" value={b.marketingOk ? "Yes" : "No"} />
        </Section>

        <Section title="Office use">
          <Row label="Followed up" value={b.contacted ? "Yes" : "No"} />
          <Row label="Notes" value={b.adminNotes ? <span className="whitespace-pre-line">{b.adminNotes}</span> : ""} />
          <Row label="ID checked (type and number)" value={<span className="block h-5" />} />
        </Section>

        <section className="mt-5 grid grid-cols-2 gap-10 break-inside-avoid">
          {["Candidate signature", "Staff signature"].map((who) => (
            <div key={who}>
              <div className="h-10 border-b border-ink/60" />
              <div className="mt-1 flex justify-between text-[11.5px] text-ink/70">
                <span>{who}</span>
                <span>Date ____ / ____ / ________</span>
              </div>
            </div>
          ))}
        </section>

        <footer className="mt-4 border-t border-line pt-2 text-center text-[10.5px] text-ink/60">{s.companyLine}</footer>
      </main>
    </>
  );
}
