import Link from "next/link";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { confirmStripeSession } from "@/lib/payments";
import { gbp } from "@/lib/pricing";

export default async function ResultPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; session_id?: string; state?: string }>;
}) {
  const { ref, session_id, state } = await searchParams;
  if (session_id) {
    try {
      await confirmStripeSession(session_id);
    } catch {
      // The webhook will still confirm the payment if this check fails.
    }
  }
  const [booking, settings] = await Promise.all([
    ref ? db.booking.findUnique({ where: { ref }, include: { course: true } }) : null,
    getSettings(),
  ]);

  if (!booking) {
    return (
      <div className="wrap max-w-xl py-16 text-center">
        <h1 className="text-2xl font-bold text-navy">We could not find that booking</h1>
        <Link href="/courses" className="btn mt-6">View courses</Link>
      </div>
    );
  }

  const paid = booking.status === "PAID" || booking.status === "PARTIAL";
  const balance = booking.totalPence - booking.amountPaidPence;
  const resumeLink = `/book/${booking.course.slug}?b=${booking.id}`;

  return (
    <div className="wrap max-w-xl py-16">
      <div className="card text-center sm:p-10">
        {paid ? (
          <>
            <p className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </p>
            <h1 className="mt-4 text-2xl font-bold text-navy">Thank you, {booking.firstName}. You are booked in.</h1>
            <p className="mt-2 text-slate-600">We have sent your details to our team. They will contact you with joining instructions.</p>
          </>
        ) : state === "cancelled" ? (
          <>
            <h1 className="text-2xl font-bold text-navy">Your payment was not completed</h1>
            <p className="mt-2 text-slate-600">No money has been taken. Your details are saved, so you can finish whenever you are ready.</p>
            <Link href={resumeLink} className="btn mt-6">Try payment again</Link>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-navy">Thank you, {booking.firstName}. We have your booking request.</h1>
            <p className="mt-2 text-slate-600">
              Payment is still to be made. Our team will contact you to arrange it, or call us on {settings.phone1}.
            </p>
          </>
        )}

        <dl className="mt-8 space-y-2 rounded-xl bg-slate-50 p-4 text-left text-sm">
          <div className="flex justify-between"><dt>Booking reference</dt><dd className="font-semibold">{booking.ref}</dd></div>
          <div className="flex justify-between gap-4"><dt>Course</dt><dd className="text-right font-semibold">{booking.course.title}</dd></div>
          {booking.preferredDate ? (
            <div className="flex justify-between gap-4"><dt>Date</dt><dd className="text-right font-semibold">{booking.preferredDate}</dd></div>
          ) : null}
          <div className="flex justify-between"><dt>Total</dt><dd className="font-semibold">{gbp(booking.totalPence)}</dd></div>
          <div className="flex justify-between"><dt>Paid</dt><dd className="font-semibold">{gbp(booking.amountPaidPence)}</dd></div>
          {balance > 0 ? (
            <div className="flex justify-between"><dt>Still to pay</dt><dd className="font-semibold text-brand">{gbp(balance)}</dd></div>
          ) : null}
        </dl>

        {booking.status === "PARTIAL" ? (
          <Link href={`/pay/${booking.id}`} className="btn-outline mt-6">Pay the remaining {gbp(balance)} now</Link>
        ) : null}
        <p className="mt-6 text-sm text-slate-500">Please keep your booking reference safe.</p>
      </div>
    </div>
  );
}
