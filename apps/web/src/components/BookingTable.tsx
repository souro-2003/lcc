import Link from "next/link";
import { gbp, STATUS_LABEL } from "@/lib/pricing";
import { deleteBooking, deleteBookings } from "@/lib/actions/admin";
import ConfirmButton from "@/components/ConfirmButton";
import { BulkDeleteBar, SelectAll } from "@/components/BulkDelete";

const FORM = "bulk-delete-bookings";

export const STATUS_STYLE: Record<string, string> = {
  LEAD: "bg-error/10 text-error",
  UNPAID: "bg-error/10 text-error",
  PARTIAL: "bg-brand/10 text-brand",
  PAID: "bg-teal/25 text-navy",
  CANCELLED: "bg-neutral/20 text-ink/60",
};

type Row = {
  id: string;
  ref: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  status: string;
  totalPence: number;
  amountPaidPence: number;
  contacted: boolean;
  createdAt: string;
  preferredDate?: string;
  course: { title: string };
  cardType?: string;
};

// With "back" (the list's own address) the table gets tick boxes and Delete buttons
export default function BookingTable({ rows, back }: { rows: Row[]; back?: string }) {
  if (!rows.length) return <p className="card text-ink/70">Nothing to show here yet.</p>;
  const del = !!back;
  return (
    <div className="space-y-3">
    {del ? <BulkDeleteBar formId={FORM} action={deleteBookings} back={back} noun="booking" /> : null}
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="min-w-full divide-y divide-line">
        <thead className="bg-neutral/20">
          <tr>
            {del ? <th className="th w-10"><SelectAll formId={FORM} /></th> : null}
            {["Booked on", "Candidate", "Email", "Phone", "Course", "Course date", "Total", "Paid", "Status", "Contacted", ""].map((h) => (
              <th key={h} className="th">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((b) => (
            <tr key={b.id}>
              {del ? (
                <td className="td">
                  <input type="checkbox" name="ids" value={b.id} form={FORM} aria-label={`Select ${b.firstName} ${b.lastName}`} className="h-4 w-4 accent-[#0065bd]" />
                </td>
              ) : null}
              <td className="td whitespace-nowrap text-ink/60">
                {new Date(b.createdAt).toLocaleDateString("en-GB", { timeZone: "Europe/London" })}
              </td>
              <td className="td font-medium text-navy">
                {b.firstName} {b.lastName}
                <span className="block text-xs font-normal text-ink/50">{b.ref}</span>
              </td>
              <td className="td"><a className="text-brand underline" href={`mailto:${b.email}`}>{b.email}</a></td>
              <td className="td whitespace-nowrap"><a href={`tel:${b.phone}`}>{b.phone}</a></td>
              <td className="td">{b.course.title}{b.cardType ? <span className="block text-xs text-ink/60">{b.cardType}</span> : null}</td>
              <td className="td min-w-[160px] text-sm">{b.preferredDate || <span className="text-ink/40">Not chosen</span>}</td>
              <td className="td whitespace-nowrap">{gbp(b.totalPence)}</td>
              <td className="td whitespace-nowrap">{gbp(b.amountPaidPence)}</td>
              <td className="td"><span className={`badge whitespace-nowrap ${STATUS_STYLE[b.status]}`}>{STATUS_LABEL[b.status]}</span></td>
              <td className="td">{b.contacted ? "Yes" : "No"}</td>
              <td className="td">
                <div className="flex gap-2">
                  <Link href={`/admin/bookings/${b.id}`} prefetch={false} className="btn-outline btn-sm">Open</Link>
                  <a href={`/admin/print/booking/${b.id}`} target="_blank" className="btn-outline btn-sm" title="Print or save the booking form as PDF">PDF</a>
                  {del ? (
                    <form action={deleteBooking}>
                      <input type="hidden" name="id" value={b.id} />
                      <input type="hidden" name="back" value={back} />
                      <ConfirmButton message={`Delete the booking for ${b.firstName} ${b.lastName} (${b.ref}) for good? This cannot be undone.`} className="btn-outline btn-sm border-error/40 text-error hover:bg-error/5">
                        Delete
                      </ConfirmButton>
                    </form>
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </div>
  );
}
