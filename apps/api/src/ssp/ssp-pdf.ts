import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";
import { DECLARATION_TEXT, ENGLISH, LABELS, READINESS, isRefresher } from "./ssp-form";

// The full registration record as a PDF, for staff to download and keep.
// Section headings, wrapped answers that never clip, page numbers. No signature box: the declaration was a tick box.

const NAVY = rgb(0.098, 0.239, 0.408);
const BRAND = rgb(0, 0.396, 0.741);
const INK = rgb(0.2, 0.25, 0.3);
const MUTED = rgb(0.42, 0.47, 0.53);
const LINE = rgb(0.85, 0.88, 0.91);
const SHADE = rgb(0.96, 0.973, 0.98);

export type PdfSsp = {
  ref: string;
  createdAt: Date;
  courseTitle: string;
  deliveryMethod: string;
  firstName: string;
  middleName: string;
  lastName: string;
  dateOfBirth: string;
  email: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  county: string;
  postcode: string;
  country: string;
  publication: string;
  answers: unknown;
  schemaVersion: string;
  declarationAccepted: boolean;
  declarationVersion: string;
  declarationText: string;
  declaredAt: Date | null;
  batch: string;
  documents: { kind: string; filename: string; size: number; mimeType?: string; data?: Uint8Array }[];
};

const ukDateTime = (d: Date) =>
  d.toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
const dmy = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("-") : iso);

const safe = (font: PDFFont, s: string) =>
  Array.from(String(s ?? "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, "-"))
    .map((ch) => {
      if (ch === "\n") return ch;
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
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      // A single very long word is broken so it never runs off the page
      let w = word;
      while (font.widthOfTextAtSize(w, size) > width) {
        let n = w.length - 1;
        while (n > 1 && font.widthOfTextAtSize(w.slice(0, n), size) > width) n--;
        if (line) {
          out.push(line);
          line = "";
        }
        out.push(w.slice(0, n));
        w = w.slice(n);
      }
      const next = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(next, size) <= width) line = next;
      else {
        if (line) out.push(line);
        line = w;
      }
    }
    out.push(line);
  }
  return out;
}

export async function sspPdf(r: PdfSsp, companyLine: string, logo: Uint8Array | null) {
  const a = (r.answers && typeof r.answers === "object" ? r.answers : {}) as Record<string, unknown>;
  const s = (k: string) => (typeof a[k] === "string" ? (a[k] as string) : "");
  const name = [r.firstName, r.middleName, r.lastName].filter(Boolean).join(" ");

  const doc = await PDFDocument.create();
  doc.setTitle(`Registration ${r.ref} ${name}`);
  doc.setAuthor("Learning Connect");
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
  const right = (t: string, yy: number, size: number, f = font, color = MUTED) => text(t, W - M - f.widthOfTextAtSize(safe(f, t), size), yy, size, f, color);

  const header = () => {
    if (img) {
      const h = 38;
      page.drawImage(img, { x: M, y: y - h, width: (img.width / img.height) * h, height: h });
    } else text("Learning Connect Construction", M, y - 24, 15, bold, NAVY);
    right("Course pre-registration", y - 13, 14, bold, NAVY);
    right(`Reference ${r.ref}`, y - 30, 10.5, bold, BRAND);
    y -= 50;
    page.drawRectangle({ x: M, y, width: CW, height: 2, color: NAVY });
    y -= 16;
  };
  const newPage = () => {
    page = doc.addPage([W, H]);
    y = H - M;
    header();
  };
  const need = (h: number) => {
    if (y - h < M + 28) newPage();
  };
  const section = (title: string) => {
    need(46);
    y -= 8;
    page.drawRectangle({ x: M, y: y - 18, width: CW, height: 20, color: SHADE });
    page.drawRectangle({ x: M, y: y - 18, width: 3, height: 20, color: BRAND });
    text(title.toUpperCase(), M + 10, y - 12, 9.5, bold, NAVY);
    y -= 22;
  };
  const LW = 200;
  const row = (label: string, value: string) => {
    const vLines = wrap(safe(font, value || "Not given"), font, 10, CW - LW - 14);
    const lLines = wrap(safe(bold, label), bold, 9, LW - 16);
    const lines = Math.max(vLines.length, lLines.length);
    // Very long answers continue on the next page, a few lines at a time
    let i = 0;
    while (i < lines) {
      const room = Math.max(1, Math.floor((y - (M + 28) - 6) / 13));
      if (room < 2 && i === 0) {
        newPage();
        continue;
      }
      const take = Math.min(lines - i, room);
      for (let k = 0; k < take; k++) {
        if (lLines[i + k]) text(lLines[i + k], M + 8, y - 12 - k * 13, 9, bold, NAVY);
        if (vLines[i + k] !== undefined) text(vLines[i + k], M + LW, y - 12 - k * 13, 10, font, value ? INK : MUTED);
      }
      y -= take * 13 + 6;
      i += take;
      if (i < lines) newPage();
    }
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: LINE });
  };
  const L = (map: string, v: string) => LABELS[map]?.[v] ?? v;

  header();
  text(`Submitted ${ukDateTime(r.createdAt)} (UK time)`, M, y, 9, font, MUTED);
  right(r.batch ? `Batch: ${r.batch}` : "Batch: not assigned yet", y, 9, font, MUTED);
  y -= 6;

  section("Course");
  row("Course", r.courseTitle);
  row("Delivery method", L("deliveryMethod", r.deliveryMethod));
  row("Publication preference", L("publication", r.publication));

  section("Candidate details");
  row("First name", r.firstName);
  row("Middle name", r.middleName);
  row("Last name", r.lastName);
  row("Date of birth", dmy(r.dateOfBirth));
  row("Individual email address", r.email);
  row("Mobile phone number", r.phone);
  row("Address", [r.address1, r.address2, r.city, r.county].filter(Boolean).join(", "));
  row("Postcode", r.postcode);
  row("Country", r.country);

  section("Identity and experience");
  row("National Insurance Number", s("niNumber"));
  row("CSCS Registration Number", s("cscsNumber"));
  row("ID type", L("idType", s("idType")));
  row("Current job title", s("jobTitle"));
  row("Supervisory or management experience", L("yesNo", s("supervisoryExperience")));
  row("Years of experience", s("yearsExperience"));
  row("Three supervisory or management responsibilities", s("responsibilities"));
  row("Previous certificate details", isRefresher(r.courseTitle) ? s("previousCertificate") : "Not applicable");

  section("Uploaded documents");
  if (!r.documents.length) row("Files", "None");
  for (const d of r.documents) row(LABELS.kind[d.kind] ?? d.kind, `${d.filename} (${Math.max(1, Math.round(d.size / 1024))} KB). Shown at the end of this PDF. Original file kept separately.`);

  section("Course readiness and support");
  const readiness = Array.isArray(a.readiness) ? (a.readiness as string[]) : [];
  READINESS.forEach((q, i) => row(q, L("yesNoNa", readiness[i] ?? "")));
  const gb = s("gbLocation");
  row("For remote training, will you be physically located in Great Britain (England, Scotland or Wales)?", L("gbLocation", gb));
  if (gb === "NO") {
    row("If not attending from Great Britain, what country will you be in?", s("outsideCountry"));
    row("If not attending from Great Britain, your GB construction employer or sponsor", s("sponsor"));
    row("Declaration of intention to work within the GB construction industry", a.gbIntention === true ? "Yes: I intend to work within the Great Britain construction industry." : "No");
  }
  row("Do you require any reasonable adjustments?", L("yesNo", s("adjustments")));
  if (s("adjustments") === "YES") row("Details of reasonable adjustments requested", s("adjustmentDetails"));

  section("English initial assessment");
  const english = Array.isArray(a.english) ? (a.english as string[]) : [];
  ENGLISH.forEach((e, i) => row(`Q${i + 1}. ${e.q}`, english[i] ?? ""));

  section("Declaration");
  row("Declaration accepted", r.declarationAccepted ? `Yes, ${r.declaredAt ? ukDateTime(r.declaredAt) : ukDateTime(r.createdAt)} (UK time)` : "No");
  row("Declaration version", r.declarationVersion || "Not recorded");
  row("Declaration text", r.declarationText || (r.declarationAccepted ? DECLARATION_TEXT : ""));
  row("Form version", r.schemaVersion || "Earlier form");

  // Uploaded documents at the end: each picture on its own page, PDF files page by page
  for (const d of r.documents) {
    if (!d.data?.length) continue;
    const title = `${LABELS.kind[d.kind] ?? d.kind}: ${d.filename}`;
    const top = () => {
      newPage();
      text(title, M, y - 2, 11, bold, NAVY);
      y -= 16;
    };
    try {
      if (d.mimeType === "application/pdf") {
        const src = await PDFDocument.load(d.data, { ignoreEncryption: true });
        const pages = await doc.embedPages(src.getPages());
        pages.forEach((ep, i) => {
          top();
          if (pages.length > 1) {
            text(`Page ${i + 1} of ${pages.length} of the uploaded file`, M, y, 9, font, MUTED);
            y -= 12;
          }
          const maxW = CW;
          const maxH = y - (M + 30);
          const k = Math.min(maxW / ep.width, maxH / ep.height, 1.5);
          const w = ep.width * k;
          const h = ep.height * k;
          page.drawPage(ep, { x: M + (CW - w) / 2, y: y - h, width: w, height: h });
          page.drawRectangle({ x: M + (CW - w) / 2, y: y - h, width: w, height: h, borderColor: LINE, borderWidth: 0.8 });
        });
      } else {
        const image = d.mimeType === "image/png" ? await doc.embedPng(d.data) : await doc.embedJpg(d.data);
        top();
        const maxH = y - (M + 30);
        const k = Math.min(CW / image.width, maxH / image.height, 1);
        const w = image.width * k;
        const h = image.height * k;
        page.drawImage(image, { x: M + (CW - w) / 2, y: y - h, width: w, height: h });
        page.drawRectangle({ x: M + (CW - w) / 2, y: y - h, width: w, height: h, borderColor: LINE, borderWidth: 0.8 });
      }
    } catch {
      top();
      for (const ln of wrap(safe(font, "This file could not be shown inside the PDF. Download the original file from the admin panel."), font, 10, CW)) {
        text(ln, M, y - 4, 10, font, MUTED);
        y -= 14;
      }
    }
  }

  // Footer and page numbers on every page
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    p.drawLine({ start: { x: M, y: M + 14 }, end: { x: W - M, y: M + 14 }, thickness: 0.6, color: LINE });
    const left = safe(font, companyLine);
    p.drawText(left, { x: M, y: M, size: 7.5, font, color: MUTED });
    const num = `Page ${i + 1} of ${pages.length}`;
    p.drawText(num, { x: W - M - font.widthOfTextAtSize(num, 8), y: M, size: 8, font, color: MUTED });
  });
  return doc.save();
}
