import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";

// The booking form a candidate gets by email: logo, booking, course, payment and, for the
// CITB HS&E Test, every answer from the full form. One or more A4 pages.

export type PdfBooking = {
  ref: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  status: string;
  preferredDate: string;
  payOption: string;
  couponCode: string;
  subtotalPence: number;
  discountPence: number;
  totalPence: number;
  amountPaidPence: number;
  trainingPence: number;
  formData: unknown;
  createdAt: Date;
  course: { title: string; type: string; location: string; duration: string; formType: string };
  payments?: { method: string; paidPence: number; checkoutId: string; transactionCode: string; paidAt: Date | null; counted: boolean }[];
};

export type PdfSettings = { siteName: string; address: string; phone1: string; email: string; companyLine: string };

const NAVY = rgb(0.098, 0.239, 0.408);
const BRAND = rgb(0, 0.396, 0.741);
const INK = rgb(0.2, 0.25, 0.3);
const MUTED = rgb(0.42, 0.47, 0.53);
const LINE = rgb(0.85, 0.88, 0.91);
const SHADE = rgb(0.96, 0.973, 0.98);

const gbp = (p: number) => `£${(p / 100).toLocaleString("en-GB", { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const ukDate = (d: Date) =>
  d.toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
const dmy = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("/") : iso);

const TYPE: Record<string, string> = { CLASSROOM: "Classroom", ONLINE: "Online (Zoom)", SELF_PACED: "Self paced" };
const STATUS: Record<string, string> = { PAID: "Paid in full", PARTIAL: "Deposit paid", UNPAID: "Not paid yet", LEAD: "Not paid yet", CANCELLED: "Cancelled" };

const L: Record<string, Record<string, string>> = {
  title: { MR: "Mr", MRS: "Mrs", MISS: "Miss", MS: "Ms", OTHER: "Other" },
  gender: { MALE: "Male", FEMALE: "Female" },
  examName: { OPERATIVE: "Operative", SUPERVISOR: "Supervisor", MAP: "MAP (Managers and Professionals)", OTHER: "Other" },
  voiceLanguage: { ENGLISH: "English", PUNJABI: "Punjabi", OTHER: "Other" },
  appointmentTime: { MORNING: "Morning (8am to 12pm)", AFTERNOON: "Afternoon (12pm to 4pm)", EVENING: "Evening (4pm to 6:30pm)" },
  nationality: { INDIAN: "Indian", PAKISTANI: "Pakistani", BRITISH: "British", OTHER: "Other" },
  contact: { EMAIL: "Email", POST: "Post", REMIND_EMAIL: "Reminder by email", REMIND_SMS: "Reminder by text", DO_NOT_CONTACT: "Do not contact" },
  idType: { PASSPORT: "Passport", DRIVING_LICENCE: "Driving licence" },
  heardFrom: { FRIEND: "Friend", GOOGLE: "Google", SOCIAL_MEDIA: "Social media", CITB: "CITB", OTHER: "Other" },
  yesNo: { YES: "Yes", NO: "No" },
};

function hseRows(raw: unknown): [string, string][] {
  const f = (raw && typeof raw === "object" ? raw : {}) as Record<string, string | string[] | boolean>;
  const v = (k: string) => (typeof f[k] === "string" ? (f[k] as string) : "");
  const o = (map: string, k: string, other = "") => (v(k) === "OTHER" && v(other) ? `Other: ${v(other)}` : L[map][v(k)] ?? v(k));
  const contact = Array.isArray(f.contact) ? f.contact.map((c) => L.contact[c] ?? c).join(", ") : "";
  return [
    ["Title", o("title", "title", "titleOther")],
    ["Gender", o("gender", "gender")],
    ["Date of birth", dmy(v("dateOfBirth"))],
    ["Nationality", o("nationality", "nationality", "nationalityOther")],
    ["Home address", [v("doorNo"), v("road"), v("town"), v("postcode")].filter(Boolean).join(", ")],
    ["Exam name", o("examName", "examName", "examOther")],
    ["Voice over", v("voiceOver") === "YES" ? `Yes, ${o("voiceLanguage", "voiceLanguage", "voiceOther")}` : v("voiceOver") === "NO" ? "No" : ""],
    ["Test date and time", v("appointmentDate") ? `${dmy(v("appointmentDate"))}, ${L.appointmentTime[v("appointmentTime")] ?? ""}` : ""],
    ["HS&E training", v("needTraining") === "YES" ? `Yes, on ${dmy(v("trainingDate"))}, 8am to 4pm` : v("needTraining") === "NO" ? "No" : ""],
    ["Contact by", contact],
    ["CITB registration number", v("citbRegNo")],
    ["Unique Learner Number", v("uln")],
    ["Employer CITB levy number", v("levyNo")],
    ["Booked a HS&E test before", L.yesNo[v("bookedBefore")] ?? ""],
    ["NI number", v("niNumber")],
    ["CITB Testing ID", v("testingId")],
    ["ID to bring", [L.idType[v("idType")] ?? "", v("idNumber") ? `ending ${v("idNumber")}` : ""].filter(Boolean).join(", ")],
    ["Next of kin", v("nextOfKin")],
    ["Heard about us from", o("heardFrom", "heardFrom", "heardOther")],
    ["Pearson VUE permission", f.pearsonConsent === true ? "Given" : "Not given"],
    ["CITB may contact by email", L.yesNo[v("citbContact")] ?? ""],
    ["Declaration", f.declaration === true ? "Accepted" : ""],
    ["Candidate signature", v("signature")],
  ];
}

// Splits text into lines that fit the width
function wrap(text: string, font: PDFFont, size: number, width: number) {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= width) line = next;
      else {
        if (line) out.push(line);
        line = word;
      }
    }
    out.push(line);
  }
  return out;
}

// Standard PDF fonts cannot draw every character; anything they cannot draw becomes "?"
const safe = (font: PDFFont, s: string) =>
  Array.from(s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, "-"))
    .map((ch) => {
      try {
        font.encodeText(ch);
        return ch;
      } catch {
        return "?";
      }
    })
    .join("");

export async function bookingPdf(b: PdfBooking, s: PdfSettings, logo: Uint8Array | null) {
  const doc = await PDFDocument.create();
  doc.setTitle(`Booking ${b.ref}`);
  doc.setAuthor(s.siteName);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const img = logo ? await doc.embedPng(logo).catch(() => null) : null;

  const W = 595.28;
  const H = 841.89;
  const M = 42;
  const CW = W - M * 2;
  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;

  const text = (t: string, x: number, yy: number, size: number, f = font, color = INK) => page.drawText(safe(f, t), { x, y: yy, size, font: f, color });

  const header = () => {
    if (img) {
      const h = 40;
      const w = (img.width / img.height) * h;
      page.drawImage(img, { x: M, y: y - h, width: w, height: h });
    } else text(s.siteName, M, y - 26, 16, bold, NAVY);
    const right = (t: string, yy: number, size: number, f = font, color = MUTED) =>
      text(t, W - M - f.widthOfTextAtSize(safe(f, t), size), yy, size, f, color);
    right("Booking form", y - 14, 15, bold, NAVY);
    right(`Reference ${b.ref}`, y - 31, 11, bold, BRAND);
    y -= 52;
    page.drawRectangle({ x: M, y, width: CW, height: 2, color: NAVY });
    y -= 16;
  };

  const footer = () => {
    page.drawLine({ start: { x: M, y: M + 14 }, end: { x: W - M, y: M + 14 }, thickness: 0.6, color: LINE });
    const t = safe(font, `${s.companyLine}`);
    page.drawText(t, { x: (W - font.widthOfTextAtSize(t, 8)) / 2, y: M, size: 8, font, color: MUTED });
  };

  const newPage = () => {
    footer();
    page = doc.addPage([W, H]);
    y = H - M;
    header();
  };
  const need = (h: number) => {
    if (y - h < M + 30) newPage();
  };

  const section = (title: string) => {
    need(40);
    y -= 6;
    page.drawRectangle({ x: M, y: y - 18, width: CW, height: 20, color: SHADE });
    page.drawRectangle({ x: M, y: y - 18, width: 3, height: 20, color: BRAND });
    text(title.toUpperCase(), M + 10, y - 12, 9.5, bold, NAVY);
    y -= 22;
  };

  const LABEL_W = 170;
  const row = (label: string, value: string, strong = false) => {
    const lines = wrap(safe(font, value || "Not given"), strong ? bold : font, 10, CW - LABEL_W - 16);
    const h = Math.max(18, lines.length * 13 + 6);
    need(h);
    text(label, M + 8, y - 12, 9.5, bold, NAVY);
    lines.forEach((ln, i) => text(ln, M + LABEL_W, y - 12 - i * 13, 10, strong ? bold : font, value ? INK : MUTED));
    y -= h;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: LINE });
  };

  header();
  for (const ln of wrap(`${s.siteName}, ${s.address}. ${[s.phone1, s.email].filter(Boolean).join(" | ")}`, font, 9, CW)) {
    text(ln, M, y, 9, font, MUTED);
    y -= 12;
  }
  text(`Booked on ${ukDate(b.createdAt)} (UK time)`, M, y, 9, font, MUTED);
  y -= 8;

  section("Candidate");
  row("Name", `${b.firstName} ${b.lastName}`, true);
  row("Email", b.email);
  row("Mobile", b.phone);

  section("Course");
  row("Course", b.course.title, true);
  row("Type", TYPE[b.course.type] ?? b.course.type);
  if (b.course.duration) row("Duration", b.course.duration);
  if (b.course.location) row("Where", b.course.location);
  if (b.preferredDate) row(b.course.formType === "HSE" ? "Test date" : b.preferredDate.includes("; ") ? "Dates" : "Date", b.preferredDate);

  if (b.course.formType === "HSE") {
    section("CITB HS&E Test form");
    for (const [label, value] of hseRows(b.formData)) row(label, value);
  }

  section("Payment");
  if (b.trainingPence) {
    row("Test booking", `${gbp(b.subtotalPence - b.trainingPence)} (non-refundable)`);
    row("HS&E training", `${gbp(b.trainingPence)} (non-refundable)`);
  } else row("Course price", gbp(b.subtotalPence));
  if (b.discountPence > 0) row(`Discount${b.couponCode ? ` (${b.couponCode})` : ""}`, `minus ${gbp(b.discountPence)}`);
  row("Total", gbp(b.totalPence), true);
  row("Paid", gbp(b.amountPaidPence));
  const balance = b.status === "CANCELLED" ? 0 : Math.max(0, b.totalPence - b.amountPaidPence);
  row("Balance to pay", gbp(balance), balance > 0);
  row("Status", STATUS[b.status] ?? b.status, true);

  if (b.course.formType === "HSE") {
    need(40);
    y -= 10;
    for (const ln of wrap("Please bring a valid passport or driving licence on the day of your test, the same ID you gave on this form. Without it the centre cannot let you take the test.", bold, 9.5, CW)) {
      text(ln, M, y, 9.5, bold, NAVY);
      y -= 13;
    }
  }

  footer();
  return Buffer.from(await doc.save());
}
