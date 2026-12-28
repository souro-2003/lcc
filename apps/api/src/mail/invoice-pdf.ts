import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";
import type { PdfBooking, PdfSettings } from "./booking-pdf";

// A one page A4 invoice for a booking: logo, who it is for, what was bought, what is paid and what is left.

const NAVY = rgb(0.098, 0.239, 0.408);
const BRAND = rgb(0, 0.396, 0.741);
const INK = rgb(0.2, 0.25, 0.3);
const MUTED = rgb(0.42, 0.47, 0.53);
const LINE = rgb(0.86, 0.89, 0.92);
const SHADE = rgb(0.957, 0.969, 0.98);
const GREEN = rgb(0.09, 0.5, 0.3);
const AMBER = rgb(0.72, 0.45, 0.02);
const RED = rgb(0.74, 0.16, 0.16);

const gbp = (p: number) => `£${(p / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const ukDate = (d: Date) => d.toLocaleDateString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "long", year: "numeric" });
const TYPE: Record<string, string> = { CLASSROOM: "Classroom", ONLINE: "Online (Zoom)", SELF_PACED: "Self paced" };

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

function wrap(text: string, font: PDFFont, size: number, width: number) {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= width) line = next;
    else {
      if (line) out.push(line);
      line = word;
    }
  }
  if (line) out.push(line);
  return out;
}

export const invoiceNumber = (ref: string) => `INV-${ref.replace(/^LCC-/, "")}`;

export async function invoicePdf(b: PdfBooking, s: PdfSettings, logo: Uint8Array | null, issued = new Date()) {
  const doc = await PDFDocument.create();
  doc.setTitle(`Invoice ${invoiceNumber(b.ref)}`);
  doc.setAuthor(s.siteName);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const img = logo ? await doc.embedPng(logo).catch(() => null) : null;

  const W = 595.28;
  const H = 841.89;
  const M = 48;
  const page: PDFPage = doc.addPage([W, H]);
  const text = (t: string, x: number, y: number, size: number, f = font, color = INK) => page.drawText(safe(f, t), { x, y, size, font: f, color });
  const right = (t: string, xr: number, y: number, size: number, f = font, color = INK) => text(t, xr - f.widthOfTextAtSize(safe(f, t), size), y, size, f, color);

  // Top band
  page.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: BRAND });
  let y = H - M;
  if (img) {
    const h = 44;
    page.drawImage(img, { x: M, y: y - h, width: (img.width / img.height) * h, height: h });
  } else text(s.siteName, M, y - 28, 16, bold, NAVY);
  right("INVOICE", W - M, y - 22, 26, bold, NAVY);

  const balance = b.status === "CANCELLED" ? 0 : Math.max(0, b.totalPence - b.amountPaidPence);
  const [label, color] =
    b.status === "CANCELLED" ? ["CANCELLED", RED] : balance === 0 && b.amountPaidPence > 0 ? ["PAID", GREEN] : b.amountPaidPence > 0 ? ["DEPOSIT PAID", AMBER] : ["UNPAID", RED];
  const lw = bold.widthOfTextAtSize(label, 9) + 16;
  page.drawRectangle({ x: W - M - lw, y: y - 46, width: lw, height: 17, borderColor: color, borderWidth: 1.2, color: rgb(1, 1, 1) });
  text(label, W - M - lw + 8, y - 41, 9, bold, color);
  y -= 74;

  // Invoice details and the two addresses
  const col2 = W / 2 + 10;
  const block = (title: string, lines: string[], x: number, top: number, width: number) => {
    text(title.toUpperCase(), x, top, 8.5, bold, MUTED);
    let yy = top - 15;
    lines.filter(Boolean).forEach((ln, i) => {
      for (const part of wrap(safe(i === 0 ? bold : font, ln), i === 0 ? bold : font, 10, width)) {
        text(part, x, yy, 10, i === 0 ? bold : font, i === 0 ? NAVY : INK);
        yy -= 13.5;
      }
    });
    return yy;
  };

  const f = (b.formData && typeof b.formData === "object" ? b.formData : {}) as Record<string, unknown>;
  const addr = [f.doorNo, f.road, f.town, f.postcode].filter((v) => typeof v === "string" && v).join(", ");
  const yFrom = block("From", [s.siteName, s.address, s.phone1, s.email], M, y, W / 2 - M - 20);
  const yTo = block("Bill to", [`${b.firstName} ${b.lastName}`, addr, b.email, b.phone], col2, y, W - M - col2);
  y = Math.min(yFrom, yTo) - 12;

  // Details strip
  page.drawRectangle({ x: M, y: y - 40, width: W - 2 * M, height: 44, color: SHADE });
  const cells: [string, string][] = [
    ["Invoice number", invoiceNumber(b.ref)],
    ["Invoice date", ukDate(issued)],
    ["Booking reference", b.ref],
    ["Booked on", ukDate(b.createdAt)],
  ];
  const cw = (W - 2 * M) / cells.length;
  cells.forEach(([k, v], i) => {
    text(k, M + 12 + i * cw, y - 13, 8.5, font, MUTED);
    text(v, M + 12 + i * cw, y - 29, 10.5, bold, NAVY);
  });
  y -= 66;

  // Items
  const xAmt = W - M - 8;
  const xQty = W - M - 120;
  text("DESCRIPTION", M + 8, y, 8.5, bold, MUTED);
  right("QTY", xQty, y, 8.5, bold, MUTED);
  right("AMOUNT", xAmt, y, 8.5, bold, MUTED);
  y -= 8;
  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 1.2, color: NAVY });

  const item = (title: string, sub: string, amount: string, qty = "1") => {
    y -= 18;
    const lines = wrap(safe(bold, title), bold, 10.5, xQty - M - 60);
    lines.forEach((ln, i) => text(ln, M + 8, y - i * 13.5, 10.5, bold, NAVY));
    if (qty) right(qty, xQty, y, 10.5);
    right(amount, xAmt, y, 10.5, bold, INK);
    y -= (lines.length - 1) * 13.5;
    if (sub) {
      y -= 13;
      for (const ln of wrap(safe(font, sub), font, 9, xQty - M - 60)) {
        text(ln, M + 8, y, 9, font, MUTED);
        y -= 11.5;
      }
      y += 11.5;
    }
    y -= 10;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: LINE });
  };

  const sub = [TYPE[b.course.type] ?? b.course.type, b.course.duration, b.course.location].filter(Boolean).join(", ") + (b.preferredDate ? `. ${b.preferredDate.includes("; ") ? "Dates" : "Date"}: ${b.preferredDate}` : "");
  item(b.course.title, sub, gbp(b.subtotalPence - b.trainingPence));
  if (b.trainingPence) item("CITB HS&E operative training", "Training session, 8am to 4pm", gbp(b.trainingPence));
  if (b.discountPence > 0) item(`Discount${b.couponCode ? ` (code ${b.couponCode})` : ""}`, "", `-${gbp(b.discountPence)}`, "");

  // Totals
  y -= 14;
  const xLab = W - M - 210;
  const total = (k: string, v: string, strong = false, c = INK) => {
    text(k, xLab, y, strong ? 11 : 10, strong ? bold : font, strong ? NAVY : MUTED);
    right(v, xAmt, y, strong ? 11 : 10, strong ? bold : font, c);
    y -= strong ? 20 : 17;
  };
  total("Subtotal", gbp(b.subtotalPence));
  if (b.discountPence > 0) total("Discount", `-${gbp(b.discountPence)}`);
  total("Total", gbp(b.totalPence), true);
  total("Paid", gbp(b.amountPaidPence), false, GREEN);
  y -= 8;
  page.drawRectangle({ x: xLab - 10, y: y - 9, width: W - M - xLab + 10, height: 28, color: balance > 0 ? rgb(1, 0.96, 0.9) : rgb(0.93, 0.97, 0.95) });
  y += 1;
  total("Balance due", gbp(balance), true, balance > 0 ? AMBER : GREEN);

  // Payments received, with SumUp's references so each one can be found in SumUp
  const received = (b.payments ?? []).filter((p) => p.counted && p.paidPence > 0);
  if (received.length) {
    y -= 18;
    text("PAYMENTS RECEIVED", M + 8, y, 8.5, bold, MUTED);
    y -= 8;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 1.2, color: NAVY });
    for (const p of received) {
      y -= 16;
      const how = p.method === "MANUAL" ? "Recorded by our team" : "Card payment (SumUp)";
      text(p.paidAt ? ukDate(p.paidAt) : "", M + 8, y, 9.5);
      text(how, M + 120, y, 9.5, bold, NAVY);
      right(gbp(p.paidPence), xAmt, y, 9.5, bold, INK);
      if (p.method !== "MANUAL") {
        const refs = [p.transactionCode ? `SumUp transaction ${p.transactionCode}` : "", p.checkoutId ? `SumUp ID ${p.checkoutId}` : ""].filter(Boolean).join("   ");
        if (refs) {
          y -= 12;
          text(refs, M + 120, y, 8, font, MUTED);
        }
      }
      y -= 8;
      page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: LINE });
    }
    y -= 6;
  }

  // Payment note
  y -= 16;
  const note =
    b.status === "CANCELLED"
      ? "This booking has been cancelled."
      : balance === 0
        ? "Paid in full by card. Thank you for your booking."
        : b.amountPaidPence > 0
          ? "Deposit paid by card. Please pay the balance before your course date, using the link in your email or by calling us."
          : "No payment has been received yet. Please call us to arrange payment.";
  for (const ln of wrap(note, font, 10, W - 2 * M)) {
    text(ln, M, y, 10, font, INK);
    y -= 13.5;
  }
  if (b.course.formType === "HSE" || b.trainingPence) {
    y -= 4;
    for (const ln of wrap("The CITB test booking and training fees are non-refundable.", font, 9, W - 2 * M)) {
      text(ln, M, y, 9, font, MUTED);
      y -= 12;
    }
  }

  // Footer
  page.drawLine({ start: { x: M, y: M + 26 }, end: { x: W - M, y: M + 26 }, thickness: 0.6, color: LINE });
  const foot = safe(font, s.companyLine);
  page.drawText(foot, { x: (W - font.widthOfTextAtSize(foot, 8)) / 2, y: M + 8, size: 8, font, color: MUTED });

  return Buffer.from(await doc.save());
}
