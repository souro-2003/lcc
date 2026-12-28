import Link from "next/link";
import { call } from "@/lib/api";
import { getSite } from "@/lib/settings";
import type { BookingSummary } from "@/lib/types";
import { gbp } from "@/lib/pricing";

export default async function ResultPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; state?: string }>;
}) {
  const { ref, state } = await searchParams;
  const query = new URLSearchParams({ ref: ref ?? "" });
  const [booking, site] = await Promise.all([
    call<BookingSummary | null>(`/bookings/result?${query}`).catch(() => null),
    getSite(),
  ]);
  const settings = site.settings;

  if (!booking) {
    return (
      <div className="wrap max-w-xl py-16 text-center">
        <h1 className="text-2xl font-semibold text-navy">We could not find that booking</h1>
        <Link href="/courses" className="btn mt-6">View courses</Link>
      </div>
    );
  }

  const paid = booking.status === "PAID" || booking.status === "PARTIAL";
  const balance = booking.totalPence - booking.amountPaidPence;
  const resumeLink = `/book/${booking.course.slug}?b=${booking.id}`;
  // The balance of a part-paid booking is paid on its own page
  const payAgain = booking.status === "PARTIAL" ? `/pay/${booking.id}` : resumeLink;
  // A payment page is open and not paid yet (or SumUp has not confirmed it yet)
  const waiting = !paid && (booking.payment === "PENDING" || booking.payment === "CREATING");
  const failed = !paid && ["FAILED", "EXPIRED", "CANCELLED"].includes(booking.payment ?? "");

  return (
    <div className="wrap max-w-xl py-16">
      <div className="card text-center sm:p-10">
        {paid ? (
          <>
            <p className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal/20 text-navy">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </p>
            <h1 className="mt-4 text-2xl font-semibold text-navy">Thank you, {booking.firstName}. You are booked in.</h1>
            <p className="mt-2 text-ink/70">Your booking form is on its way to your email as a PDF. Our team will contact you with joining instructions.</p>
          </>
        ) : state === "offline" ? (
          <>
            <h1 className="text-2xl font-semibold text-navy">Thank you, {booking.firstName}. We have your booking request.</h1>
            <p className="mt-2 text-ink/70">
              We have emailed your invoice and booking form. Payment is still to be made: our team will contact you to arrange it, or call us on {settings.phone1}.
            </p>
          </>
        ) : waiting ? (
          <>
            <h1 className="text-2xl font-semibold text-navy">We are waiting for SumUp to confirm your payment</h1>
            <p className="mt-2 text-ink/70">
              If you have just paid, this can take a moment. Please refresh this page rather than paying again. If you did not finish paying, you can go back to the same payment page.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href={`/booking/result?ref=${encodeURIComponent(booking.ref)}`} className="btn">Refresh</Link>
              <Link href={payAgain} className="btn-outline">Back to payment</Link>
            </div>
          </>
        ) : failed || state === "cancelled" ? (
          <>
            <h1 className="text-2xl font-semibold text-navy">Your payment did not go through</h1>
            <p className="mt-2 text-ink/70">No money has been taken. Your details are saved, so you can try again whenever you are ready, or call us on {settings.phone1}.</p>
            <Link href={payAgain} className="btn mt-6">Try payment again</Link>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-semibold text-navy">Thank you, {booking.firstName}. We have your booking request.</h1>
            <p className="mt-2 text-ink/70">Your booking is not paid yet. You can pay now, or call us on {settings.phone1}.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href={`/booking/result?ref=${encodeURIComponent(booking.ref)}`} className="btn-outline">Refresh</Link>
              <Link href={payAgain} className="btn">Pay now</Link>
            </div>
          </>
        )}

        <dl className="mt-8 space-y-2 rounded-xl bg-neutral/20 p-4 text-left text-sm">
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
        <p className="mt-6 text-sm text-ink/60">Please keep your booking reference safe.</p>
      </div>
    </div>
  );
}
