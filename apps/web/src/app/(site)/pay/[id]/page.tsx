import Link from "next/link";
import { call } from "@/lib/api";
import type { BookingSummary } from "@/lib/types";
import { gbp } from "@/lib/pricing";
import { payBalance } from "@/lib/actions/booking";

export default async function PayBalancePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const booking = await call<BookingSummary | null>(`/bookings/balance/${encodeURIComponent(id)}`).catch(() => null);

  if (!booking) {
    return (
      <div className="wrap max-w-xl py-16 text-center">
        <h1 className="text-2xl font-semibold text-navy">There is nothing to pay on this link</h1>
        <p className="mt-2 text-slate-600">The booking may already be paid in full. Please call us if you need help.</p>
        <Link href="/" className="btn mt-6">Back to home</Link>
      </div>
    );
  }

  const balance = booking.totalPence - booking.amountPaidPence;
  return (
    <div className="wrap max-w-xl py-16">
      <div className="card text-center sm:p-10">
        <h1 className="text-2xl font-semibold text-navy">Pay your remaining balance</h1>
        <p className="mt-2 text-slate-600">
          {booking.course.title}, booking reference {booking.ref}
        </p>
        <p className="mt-6 text-4xl font-semibold text-brand">{gbp(balance)}</p>
        <p className="mt-1 text-sm text-slate-500">
          Total {gbp(booking.totalPence)}, already paid {gbp(booking.amountPaidPence)}
        </p>
        <form action={payBalance} className="mt-8">
          <input type="hidden" name="bookingId" value={booking.id} />
          <button className="btn w-full py-4 text-base">Pay {gbp(balance)} securely</button>
        </form>
      </div>
    </div>
  );
}
