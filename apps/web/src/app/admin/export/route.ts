import { admin } from "@/lib/api";
import { pounds, STATUS_LABEL } from "@/lib/pricing";
import type { Booking } from "@/lib/types";

const cell = (value: unknown) => {
  let s = String(value ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s; // stops spreadsheet formulas hidden in form input
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const url = new URL(req.url);
  const filter = encodeURIComponent(url.searchParams.get("filter") ?? "all");
  const q = encodeURIComponent(url.searchParams.get("q") ?? "");
  const rows = await admin<Booking[]>(`/admin/bookings?filter=${filter}&q=${q}`);

  const header = ["Date", "Reference", "First name", "Last name", "Email", "Phone", "Course", "CSCS card", "Chosen date", "Status", "Total (£)", "Paid (£)", "Balance (£)", "Coupon", "Contacted", "Notes"];
  const lines = rows.map((b) =>
    [
      b.createdAt.slice(0, 10),
      b.ref,
      b.firstName,
      b.lastName,
      b.email,
      b.phone,
      b.course.title,
      b.cardType,
      b.preferredDate,
      STATUS_LABEL[b.status],
      pounds(b.totalPence),
      pounds(b.amountPaidPence),
      pounds(Math.max(0, b.totalPence - b.amountPaidPence)),
      b.couponCode,
      b.contacted ? "Yes" : "No",
      b.adminNotes,
    ].map(cell).join(",")
  );

  return new Response("\uFEFF" + [header.map(cell).join(","), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="lcc-bookings-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
