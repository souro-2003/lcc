import { gbp, STATUS_LABEL } from "@/lib/pricing";
import { CITB_CONTACT_TEXT, dmy, EMPTY_HSE, HSE_OPTIONS, DECLARATION_TEXT, ID_NOTE, PEARSON_TEXT, type HseForm } from "@/lib/hse";
import type { Booking, BookingDoc } from "@/lib/types";

type Settings = { siteName: string; address: string; phone1: string; email: string; companyLine: string };

const ukDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });

// A tick box: filled when chosen, empty when not
function Box({ on, label }: { on: boolean; label: string }) {
  return (
    <span className={`mr-4 inline-flex items-center gap-1.5 whitespace-nowrap ${on ? "font-semibold text-navy" : "text-ink/55"}`}>
      <span className={`print-color inline-flex h-[13px] w-[13px] items-center justify-center border ${on ? "border-navy bg-navy text-white" : "border-ink/50"}`}>
        {on ? (
          <svg viewBox="0 0 12 12" className="h-[9px] w-[9px]" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3L9.5 3.5" /></svg>
        ) : null}
      </span>
      {label}
    </span>
  );
}

function Choices({ k, value, values }: { k: string; value?: string; values?: string[] }) {
  return (
    <>
      {HSE_OPTIONS[k].map(([v, l]) => (
        <Box key={v} on={values ? values.includes(v) : value === v} label={l} />
      ))}
    </>
  );
}

function Row({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) {
  return (
    <tr className="border-b border-line align-top">
      <th className="print-color w-[34%] bg-[#f5f8fa] px-3 py-[5px] text-left text-[11.5px] font-semibold text-navy">
        {label}
        {sub ? <span className="block text-[10px] font-normal text-ink/55">{sub}</span> : null}
      </th>
      <td className="px-3 py-[5px] text-[12px] leading-relaxed text-ink">{children}</td>
    </tr>
  );
}

const Val = ({ v }: { v?: string }) => (v ? <span className="font-semibold uppercase text-navy">{v}</span> : <span className="text-ink/35">Not given</span>);

function Table({ children }: { children: React.ReactNode }) {
  return (
    <table className="mt-3 w-full border-x border-t border-line">
      <tbody>{children}</tbody>
    </table>
  );
}

function Header({ s, b, page, pages }: { s: Settings; b: Booking; page: number; pages: number }) {
  return (
    <header className="flex items-start justify-between gap-6 border-b-2 border-navy pb-3">
      <div className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/lcc_logo.png" alt={s.siteName} className="h-12 w-auto" />
        <div className="text-[11px] leading-snug text-ink/70">
          <p className="font-semibold text-navy">{s.siteName}</p>
          <p>{s.address}</p>
          <p>{[s.phone1, s.email].filter(Boolean).join("  |  ")}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="whitespace-nowrap text-[15px] font-bold leading-tight text-navy">CITB HS&amp;E Test booking form</p>
        <p className="mt-1 text-[12.5px] font-semibold text-brand">Reference {b.ref}</p>
        <p className="text-[10.5px] text-ink/60">Page {page} of {pages}</p>
      </div>
    </header>
  );
}

function Footer({ s }: { s: Settings }) {
  return <footer className="mt-4 border-t border-line pt-2 text-center text-[10px] text-ink/55">{s.companyLine}</footer>;
}

const sheet = "sheet mx-auto my-6 bg-white p-[13mm] shadow-[0_10px_30px_rgba(25,61,104,0.12)] print:my-0 print:p-0 print:shadow-none";

// The CITB Health, Safety and Environment Test booking, laid out like the paper form on two A4 pages
export default function HsePrint({ b, s, docs = [] }: { b: Booking; s: Settings; docs?: BookingDoc[] }) {
  const f = { ...EMPTY_HSE, contact: [], ...(b.formData ?? {}) } as HseForm;
  const training = b.trainingPence ?? 0;
  // Each document gets its own A4 page, as large as it fits
  const docPages: BookingDoc[][] = docs.map((d) => [d]);
  const pages = 2 + docPages.length;
  const balance = b.status === "CANCELLED" ? 0 : Math.max(0, b.totalPence - b.amountPaidPence);

  return (
    <>
      <main className={sheet}>
        <Header s={s} b={b} page={1} pages={pages} />
        <p className="mt-3 text-[11px] leading-relaxed text-ink/75">
          Booked online on {ukDateTime(b.createdAt)} (UK time). Answers are shown in capital letters. Chosen options are ticked.
        </p>

        <Table>
          <Row label="Title"><Choices k="title" value={f.title} />{f.title === "OTHER" ? <Val v={f.titleOther} /> : null}</Row>
          <Row label="First name or given name"><Val v={b.firstName} /></Row>
          <Row label="Last name or surname"><Val v={b.lastName} /></Row>
          <Row label="Gender"><Choices k="gender" value={f.gender} /></Row>
          <Row label="Date of birth" sub="Day / month / year"><Val v={dmy(f.dateOfBirth)} /></Row>
          <Row label="Full home address">
            <span className="grid grid-cols-[90px_1fr] gap-y-0.5">
              <span className="text-ink/60">Door number</span><Val v={f.doorNo} />
              <span className="text-ink/60">Road name</span><Val v={f.road} />
              <span className="text-ink/60">Town</span><Val v={f.town} />
              <span className="text-ink/60">Postcode</span><Val v={f.postcode} />
            </span>
          </Row>
          <Row label="Mobile or telephone"><Val v={b.phone} /></Row>
          <Row label="Email address"><span className="font-semibold text-navy">{b.email}</span></Row>
          <Row label="Exam name">
            <Choices k="examName" value={f.examName} />
            {f.examName === "OTHER" ? <span className="block">Exam: <Val v={f.examOther} /></span> : null}
          </Row>
          <Row label="Voice over language" sub="If no language is chosen, English is used">
            <Box on={f.voiceOver === "YES"} label="Yes, I need voice over (if available)" />
            {f.voiceOver === "YES" ? (
              <span className="mt-1 block pl-5">
                <Choices k="voiceLanguage" value={f.voiceLanguage} />
                {f.voiceLanguage === "OTHER" ? <Val v={f.voiceOther} /> : null}
              </span>
            ) : null}
            <span className="mt-1 block"><Box on={f.voiceOver === "NO"} label="No, I do not need voice over" /></span>
          </Row>
          <Row label="Preferred date and time of appointment">
            <Val v={dmy(f.appointmentDate)} />
            <span className="mt-1 block"><Choices k="appointmentTime" value={f.appointmentTime} /></span>
          </Row>
          <Row label="Your nationality">
            <Choices k="nationality" value={f.nationality} />
            {f.nationality === "OTHER" ? <Val v={f.nationalityOther} /> : null}
          </Row>
          <Row label="Do you need CITB Health, Safety and Environment training?">
            <Choices k="needTraining" value={f.needTraining} />
            {f.needTraining === "YES" ? <span className="mt-1 block">Training date: <Val v={dmy(f.trainingDate)} /> (8am to 4pm)</span> : null}
          </Row>
        </Table>
        <Footer s={s} />
      </main>

      <main className={`${sheet} break-before-page`}>
        <Header s={s} b={b} page={2} pages={pages} />
        <Table>
          <Row label="How should we contact you?" sub="No choice means email and text message">
            <span className="grid grid-cols-2 gap-y-1"><Choices k="contact" values={f.contact} /></span>
          </Row>
          <Row label="CITB registration number" sub="CSCS card number"><Val v={f.citbRegNo} /></Row>
          <Row label="Unique Learner Number" sub="If known"><Val v={f.uln} /></Row>
          <Row label="Employer or company CITB levy registration number" sub="If known"><Val v={f.levyNo} /></Row>
          <Row label="Has a CITB HS&E test been booked for you before?"><Choices k="bookedBefore" value={f.bookedBefore} /></Row>
          <Row label="NI number" sub="If known"><Val v={f.niNumber} /></Row>
          <Row label="CITB Testing ID" sub="If known"><Val v={f.testingId} /></Row>
          <Row label="What ID will you bring?" sub="ID number, last 4 letters or numbers">
            <Choices k="idType" value={f.idType} />
            <span className="mt-1 block">Number ending: <Val v={f.idNumber} /></span>
          </Row>
          <Row label="Next of kin" sub="Name and contact number"><Val v={f.nextOfKin} /></Row>
          <Row label="How did you hear about us?">
            <Choices k="heardFrom" value={f.heardFrom} />
            {f.heardFrom === "OTHER" ? <Val v={f.heardOther} /> : null}
          </Row>
        </Table>

        <div className="mt-3 space-y-1.5 border border-line p-2.5 text-[10px] leading-snug text-ink/75">
          <p><Box on={f.pearsonConsent} label="Agreed" /> {PEARSON_TEXT}</p>
          <p>{CITB_CONTACT_TEXT} <span className="ml-2"><Choices k="citbContact" value={f.citbContact} /></span></p>
          {/* The declaration includes the terms; older bookings without it show the terms box they accepted */}
          {f.declaration ? (
            <p><Box on label="Agreed" /> {DECLARATION_TEXT}</p>
          ) : (
            <p>
              <Box on={!!b.acceptedTerms} label="Agreed" /> I accept the Terms and Conditions, Admission Policy, Privacy Policy and Cancellation Policy of Learning Connect
              Construction.
            </p>
          )}
          <p className="font-semibold text-navy">{ID_NOTE}</p>
        </div>

        <Table>
          <Row label="Fees" sub="Non-refundable">
            HS&amp;E test booking {gbp(b.subtotalPence - training)}
            {training ? <>, CITB HS&amp;E operative training {gbp(training)}</> : null}
            {b.discountPence > 0 ? <>, discount{b.couponCode ? ` (code ${b.couponCode})` : ""} minus {gbp(b.discountPence)}</> : null}
          </Row>
          <Row label="Payment">
            Total <b>{gbp(b.totalPence)}</b>, paid {gbp(b.amountPaidPence)}, balance <b className={balance > 0 ? "text-error" : ""}>{gbp(balance)}</b>. Status:{" "}
            <b className="text-navy">{STATUS_LABEL[b.status] ?? b.status}</b>
          </Row>
          <Row label="Office notes">{b.adminNotes ? <span className="whitespace-pre-line">{b.adminNotes}</span> : <span className="block h-4" />}</Row>
        </Table>

        <div className="mt-4 flex items-end gap-4 text-[11px] text-ink/70">
          <span>Candidate sign and date</span>
          <span className="flex-1 border-b border-ink/50 pb-0.5 text-[12px] font-semibold text-navy">
            {f.signature ? `${f.signature}, ${ukDateTime(b.createdAt).split(" at ")[0]}` : "\u00a0"}
          </span>
        </div>
        <Footer s={s} />
      </main>

      {docPages.map((group, n) => (
        <main key={n} className={`${sheet} break-before-page`}>
          <Header s={s} b={b} page={3 + n} pages={pages} />
          <h2 className="print-color mt-3 border-l-4 border-brand bg-brand/[0.06] px-3 py-1 text-[12px] font-bold uppercase tracking-wide text-navy">
            Uploaded documents
          </h2>
          {group.map((d, i) => (
            <figure key={d.id} className="mt-3 break-inside-avoid border border-line p-2">
              <figcaption className="mb-2 flex justify-between text-[11px]">
                <span className="font-semibold text-navy">{d.kind === "ID" ? "ID document" : "Other document"} {n + i + 1} of {docs.length}</span>
                <span className="truncate pl-4 text-ink/60">{d.filename}</span>
              </figcaption>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/admin/doc/${d.id}`} alt={d.filename} className="mx-auto block max-h-[205mm] w-auto max-w-full object-contain" />
            </figure>
          ))}
          <Footer s={s} />
        </main>
      ))}
    </>
  );
}
