import Link from "next/link";
import { headers } from "next/headers";
import { randomUUID } from "crypto";
import { notFound } from "next/navigation";
import { admin } from "@/lib/api";
import type { Booking, BookingDoc } from "@/lib/types";
import { gbp, STATUS_LABEL } from "@/lib/pricing";
import { hseRows } from "@/lib/hse";
import { STATUS_STYLE } from "@/components/BookingTable";
import { deleteBooking, emailBookingForm, recordPayment, setBookingCancelled, syncPayments, updateBooking } from "@/lib/actions/admin";

const PAY_LABEL: Record<string, string> = {
  CREATING: "Opening",
  PENDING: "Not paid yet",
  PAID: "Paid",
  FAILED: "Failed",
  EXPIRED: "Expired unpaid",
  CANCELLED: "Closed unpaid",
};
const when = (d: string) =>
  new Date(d).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default async function BookingDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; emailed?: string; mailerror?: string; checked?: string }>;
}) {
  const { id } = await params;
  const { saved, emailed, mailerror, checked } = await searchParams;
  const b = await admin<Booking | null>(`/admin/bookings/${encodeURIComponent(id)}`);
  if (!b) notFound();
  const docs = b.course.formType === "HSE" ? await admin<BookingDoc[]>(`/admin/bookings/${encodeURIComponent(id)}/docs`).catch(() => []) : [];

  const h = await headers();
  const base = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const balance = Math.max(0, b.totalPence - b.amountPaidPence);
  const unpaid = b.status === "LEAD" || b.status === "UNPAID";
  const payLink = unpaid ? `${base}/book/${b.course.slug}?b=${b.id}` : b.status === "PARTIAL" ? `${base}/pay/${b.id}` : "";
  const mail = `mailto:${b.email}?subject=${encodeURIComponent(`Your ${b.course.title} booking (${b.ref})`)}&body=${encodeURIComponent(
    `Hi ${b.firstName},\n\nYou can finish your booking here:\n${payLink}\n\nLearning Connect Construction`
  )}`;

  const row = (label: string, value: React.ReactNode) => (
    <div className="flex justify-between gap-4 border-b border-line py-2 text-sm last:border-0">
      <dt className="text-ink/60">{label}</dt>
      <dd className="text-right font-medium text-navy">{value || "Not given"}</dd>
    </div>
  );

  return (
    <div className="space-y-6">
      <Link href="/admin/bookings" className="text-sm font-semibold text-brand">Back to bookings</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold text-navy">{b.firstName} {b.lastName}</h1>
        <span className={`badge ${STATUS_STYLE[b.status]}`}>{STATUS_LABEL[b.status]}</span>
        <a href={`/admin/print/booking/${b.id}`} target="_blank" className="btn-outline btn-sm ml-auto">
          Print or save booking form as PDF
        </a>
      </div>
      {saved ? <p className="rounded-xl bg-teal/15 p-3 text-sm text-navy">Saved.</p> : null}
      {emailed ? <p className="bg-teal/15 p-3 text-sm text-navy">Invoice and booking form emailed to {b.email}.</p> : null}
      {mailerror ? <p className="bg-error/10 p-3 text-sm text-error">{mailerror}</p> : null}
      {checked ? <p className="bg-teal/15 p-3 text-sm text-navy">Checked with SumUp. The payments below are up to date.</p> : null}

      <div className="flex flex-wrap items-center gap-3 border border-line bg-white p-4 text-sm">
        <span className="text-ink/70">
          {b.emailedAt
            ? `Invoice and booking form last emailed to the candidate on ${new Date(b.emailedAt).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}.`
            : "The invoice and booking form are emailed to the candidate when they pay."}
        </span>
        <a href={`/admin/booking-invoice/${b.id}`} target="_blank" className="btn-outline btn-sm ml-auto">See invoice</a>
        <a href={`/admin/booking-pdf/${b.id}`} target="_blank" className="btn-outline btn-sm">See booking form</a>
        <form action={emailBookingForm}>
          <input type="hidden" name="id" value={b.id} />
          <button className="btn btn-sm">{b.emailedAt ? "Send it again" : "Email it now"}</button>
        </form>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <dl className="card">
          {row("Reference", b.ref)}
          {row("Email", <a className="text-brand underline" href={`mailto:${b.email}`}>{b.email}</a>)}
          {row("Phone", <a href={`tel:${b.phone}`}>{b.phone}</a>)}
          {row("Course", b.course.title)}
          {b.cardType ? row("CSCS card", b.cardType) : null}
          {row("Chosen date", b.preferredDate)}
          {row("Started (UK time)", new Date(b.createdAt).toLocaleString("en-GB", { timeZone: "Europe/London", dateStyle: "medium", timeStyle: "short" }))}
          {row("Marketing emails", b.marketingOk ? "Agreed" : "Not agreed")}
        </dl>
        <dl className="card">
          {b.trainingPence ? row("Test price", gbp(b.subtotalPence - b.trainingPence)) : null}
          {b.trainingPence ? row("HS&E training", gbp(b.trainingPence)) : null}
          {row(b.trainingPence ? "Price in total" : "Course price", gbp(b.subtotalPence))}
          {row("Coupon", b.couponCode)}
          {row("Discount", gbp(b.discountPence))}
          {row("Total", gbp(b.totalPence))}
          {row("Payment choice", b.payOption === "PARTIAL" ? "Deposit" : "Full")}
          {row("Paid so far", gbp(b.amountPaidPence))}
          {row("Still to pay", gbp(balance))}
        </dl>
      </div>

      {b.course.formType === "HSE" && b.formData && Object.keys(b.formData).length ? (
        <div className="card">
          <h2 className="mb-2 font-semibold text-navy">CITB HS&amp;E Test form answers</h2>
          <dl className="grid gap-x-8 md:grid-cols-2">
            {hseRows(b.formData).map(([label, value]) => (
              <div key={label}>{row(label, value)}</div>
            ))}
          </dl>
        </div>
      ) : null}

      {b.course.formType === "HSE" ? (
        <div className="card">
          <h2 className="mb-3 font-semibold text-navy">Uploaded documents ({docs.length})</h2>
          {docs.length ? (
            <div className="flex flex-wrap gap-4">
              {docs.map((d) => (
                <a key={d.id} href={`/admin/doc/${d.id}`} target="_blank" className="block w-40 border border-line bg-white p-1.5 hover:border-brand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/admin/doc/${d.id}`} alt={d.filename} loading="lazy" className="h-28 w-full bg-neutral/30 object-contain" />
                  <span className="mt-1 block text-[11px] font-semibold text-navy">{d.kind === "ID" ? "ID" : "Other document"}</span>
                  <span className="block truncate text-[11px] text-ink/60" title={d.filename}>{d.filename}</span>
                </a>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink/60">No documents uploaded.</p>
          )}
        </div>
      ) : null}

      <div className="card">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 className="font-semibold text-navy">Payments</h2>
          <form action={syncPayments} className="ml-auto">
            <input type="hidden" name="id" value={b.id} />
            <button className="btn-outline btn-sm">Check with SumUp now</button>
          </form>
        </div>
        {b.payments?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-ink/60">
                <tr>
                  <th className="py-2 pr-4">Started</th>
                  <th className="py-2 pr-4">How</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Result</th>
                  <th className="py-2">Notes</th>
                </tr>
              </thead>
              <tbody>
                {b.payments.map((p) => (
                  <tr key={p.id} className="border-t border-line align-top">
                    <td className="py-2 pr-4 whitespace-nowrap">{when(p.createdAt)}</td>
                    <td className="py-2 pr-4">{p.method === "MANUAL" ? "Recorded by team" : "SumUp card"}</td>
                    <td className="py-2 pr-4 whitespace-nowrap">{gbp(p.status === "PAID" ? p.paidPence : p.amountPence)}</td>
                    <td className="py-2 pr-4 whitespace-nowrap">
                      <span className={`font-semibold ${p.status === "PAID" ? "text-navy" : p.status === "PENDING" || p.status === "CREATING" ? "text-brand" : "text-ink/60"}`}>
                        {PAY_LABEL[p.status] ?? p.status}
                      </span>
                      {p.paidAt ? <span className="block text-xs text-ink/60">{when(p.paidAt)}</span> : null}
                    </td>
                    <td className="py-2 text-xs text-ink/70">
                      {p.note}
                      {p.transactionCode ? <span className="block font-semibold text-navy">SumUp transaction {p.transactionCode}</span> : null}
                      {p.checkoutId ? <span className="block text-ink/50">SumUp ID {p.checkoutId}</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-ink/60">No payment attempts yet.</p>
        )}
      </div>

      {payLink && b.status !== "CANCELLED" ? (
        <div className="card space-y-3">
          <h2 className="font-semibold text-navy">Chase this payment</h2>
          <p className="text-sm text-ink/70">Send the candidate this link. It opens their booking at the payment step.</p>
          <input readOnly value={payLink} className="input text-sm" />
          <a href={mail} className="btn-outline">Email the link to {b.email}</a>
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        <form action={updateBooking} className="card space-y-4">
          <h2 className="font-semibold text-navy">Follow up notes</h2>
          <input type="hidden" name="id" value={b.id} />
          <textarea name="adminNotes" defaultValue={b.adminNotes} rows={4} className="input" placeholder="e.g. Called on Monday, will pay Friday" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="contacted" defaultChecked={b.contacted} className="h-4 w-4" /> We have contacted this candidate
          </label>
          <button className="btn">Save notes</button>
        </form>

        <div className="space-y-6">
          {balance > 0 && b.status !== "CANCELLED" ? (
            <form action={recordPayment} className="card space-y-4">
              <h2 className="font-semibold text-navy">Record a payment taken by phone, bank or cash</h2>
              <input type="hidden" name="id" value={b.id} />
              {/* Pressing the button twice records the payment once */}
              <input type="hidden" name="token" value={randomUUID()} />
              <div>
                <label className="label" htmlFor="amount">Amount received (£)</label>
                <input id="amount" name="amount" type="number" step="0.01" min="0.01" defaultValue={(balance / 100).toFixed(2)} className="input" />
              </div>
              <button className="btn">Add payment</button>
            </form>
          ) : null}
          <div className="card flex flex-wrap gap-3">
            {b.status !== "CANCELLED" ? (
              <form action={setBookingCancelled}>
                <input type="hidden" name="id" value={b.id} />
                <button className="btn-outline">Mark as cancelled</button>
              </form>
            ) : null}
            <form action={deleteBooking}>
              <input type="hidden" name="id" value={b.id} />
              <button className="btn-outline text-error">Delete permanently</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
