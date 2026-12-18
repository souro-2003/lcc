import Link from "next/link";
import { gbp, STATUS_LABEL } from "@/lib/pricing";

export const STATUS_STYLE: Record<string, string> = {
  LEAD: "bg-orange-100 text-orange-800",
  UNPAID: "bg-red-100 text-red-800",
  PARTIAL: "bg-amber-100 text-amber-800",
  PAID: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-slate-200 text-slate-600",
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
  course: { title: string };
};

export default function BookingTable({ rows }: { rows: Row[] }) {
  if (!rows.length) return <p className="card text-slate-600">Nothing to show here yet.</p>;
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-slate-200">
        <thead className="bg-slate-50">
          <tr>
            {["Date", "Candidate", "Email", "Phone", "Course", "Total", "Paid", "Status", "Contacted", ""].map((h) => (
              <th key={h} className="th">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((b) => (
            <tr key={b.id}>
              <td className="td whitespace-nowrap text-slate-500">
                {new Date(b.createdAt).toLocaleDateString("en-GB", { timeZone: "Europe/London" })}
              </td>
              <td className="td font-medium text-navy">
                {b.firstName} {b.lastName}
                <span className="block text-xs font-normal text-slate-400">{b.ref}</span>
              </td>
              <td className="td"><a className="text-brand underline" href={`mailto:${b.email}`}>{b.email}</a></td>
              <td className="td whitespace-nowrap"><a href={`tel:${b.phone}`}>{b.phone}</a></td>
              <td className="td">{b.course.title}</td>
              <td className="td whitespace-nowrap">{gbp(b.totalPence)}</td>
              <td className="td whitespace-nowrap">{gbp(b.amountPaidPence)}</td>
              <td className="td"><span className={`badge whitespace-nowrap ${STATUS_STYLE[b.status]}`}>{STATUS_LABEL[b.status]}</span></td>
              <td className="td">{b.contacted ? "Yes" : "No"}</td>
              <td className="td"><Link href={`/admin/bookings/${b.id}`} className="btn-outline btn-sm">Open</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
