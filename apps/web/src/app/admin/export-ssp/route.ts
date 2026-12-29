import { admin } from "@/lib/api";
import type { SspRegistration } from "@/lib/types";
import { SSP_DELIVERY, SSP_PUBLICATION, SSP_STATUS, ukDate } from "@/lib/ssp";

const cell = (value: unknown) => {
  let s = String(value ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s; // stops spreadsheet formulas hidden in form input
  return `"${s.replace(/"/g, '""')}"`;
};

// SSP Registration list as a CSV file, with the same filters as the admin page
export async function GET(req: Request) {
  const url = new URL(req.url);
  const rows = await admin<SspRegistration[]>(`/admin/ssp?${url.searchParams.toString()}`);
  const header = ["Sent", "Reference", "Course", "Delivery", "First name", "Middle name", "Last name", "Date of birth", "Email", "Mobile", "Street address", "Address line 2", "Town or city", "County", "Postcode", "Country", "Certificate", "Batch", "Review status", "Contacted", "Notes"];
  const lines = rows.map((r) =>
    [
      new Date(r.createdAt).toLocaleDateString("en-GB", { timeZone: "Europe/London" }),
      r.ref, r.courseTitle, SSP_DELIVERY[r.deliveryMethod], r.firstName, r.middleName, r.lastName, ukDate(r.dateOfBirth), r.email, r.phone,
      r.address1, r.address2, r.city, r.county, r.postcode, r.country, SSP_PUBLICATION[r.publication], r.batch ?? "", SSP_STATUS[r.status] ?? r.status, r.contacted ? "Yes" : "No", r.adminNotes,
    ].map(cell).join(",")
  );
  return new Response("\uFEFF" + [header.map(cell).join(","), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="lcc-ssp-registrations-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
