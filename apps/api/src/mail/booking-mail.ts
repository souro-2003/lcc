import { Injectable, Logger } from "@nestjs/common";
import nodemailer, { type Transporter } from "nodemailer";
import { PrismaService } from "../prisma.service";
import { DEFAULT_SETTINGS } from "../util";
import { bookingPdf } from "./booking-pdf";
import { invoiceNumber, invoicePdf } from "./invoice-pdf";

// Sends the candidate their booking form as a PDF (with the logo) when a payment comes in.
// Uses your own email account by SMTP: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and MAIL_FROM.
// Without these settings nothing is sent and the booking carries on as normal.

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
const gbp = (p: number) => `£${(p / 100).toLocaleString("en-GB", { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

@Injectable()
export class BookingMail {
  private readonly log = new Logger("BookingMail");
  private transport: Transporter | null = null;
  private logo: Uint8Array | null = null;

  constructor(private readonly db: PrismaService) {}

  ready() {
    return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  }

  private mailer() {
    if (!this.transport) {
      const port = Number(process.env.SMTP_PORT) || 465;
      this.transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
    }
    return this.transport;
  }

  private site() {
    return (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  }

  // The logo comes from the website, so a new logo there shows in the PDF too
  private async getLogo() {
    if (this.logo) return this.logo;
    try {
      const res = await fetch(`${this.site()}/lcc_logo.png`);
      if (res.ok) this.logo = new Uint8Array(await res.arrayBuffer());
    } catch {
      // The PDF falls back to the company name
    }
    return this.logo;
  }

  private async settings() {
    const rows = await this.db.setting.findMany();
    return { ...(DEFAULT_SETTINGS as Record<string, string>), ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  }

  // The PDF on its own, for the admin to download or check
  async pdfFor(bookingId: string) {
    const b = await this.db.booking.findUnique({ where: { id: bookingId }, include: { course: true, payments: { where: { counted: true }, orderBy: { createdAt: "asc" } } } });
    if (!b) return null;
    const s = await this.settings();
    return { ref: b.ref, pdf: await bookingPdf(b, s as never, await this.getLogo()) };
  }

  // The invoice on its own, for the admin to see or download
  async invoiceFor(bookingId: string) {
    const b = await this.db.booking.findUnique({ where: { id: bookingId }, include: { course: true, payments: { where: { counted: true }, orderBy: { createdAt: "asc" } } } });
    if (!b) return null;
    const s = await this.settings();
    return { number: invoiceNumber(b.ref), pdf: await invoicePdf(b, s as never, await this.getLogo()) };
  }

  // Returns true when the email went out
  async send(bookingId: string, reason: "first" | "payment" | "resend" | "request" = "first") {
    if (!this.ready()) {
      this.log.warn("Booking email not sent: SMTP settings are missing");
      return { ok: false, error: "Email is not set up yet. Add the SMTP settings to the API." };
    }
    try {
      const b = await this.db.booking.findUnique({ where: { id: bookingId }, include: { course: true, payments: { where: { counted: true }, orderBy: { createdAt: "asc" } } } });
      if (!b || !b.email) return { ok: false, error: "Booking not found" };
      const s = await this.settings();
      const logo = await this.getLogo();
      const pdf = await bookingPdf(b, s as never, logo);
      const invoice = await invoicePdf(b, s as never, logo);
      // Names from the HS&E form are saved in capitals: "ASHA" becomes "Asha" in the greeting
      const first = b.firstName === b.firstName.toUpperCase() ? b.firstName.toLowerCase().replace(/(^|[\s-])\S/g, (c) => c.toUpperCase()) : b.firstName;
      const balance = b.status === "CANCELLED" ? 0 : Math.max(0, b.totalPence - b.amountPaidPence);
      const subject =
        reason === "request"
          ? `Booking received: ${b.course.title} (${b.ref})`
          : reason === "payment" ? `Payment received for booking ${b.ref}` : b.status === "PAID" || b.status === "PARTIAL" ? `Booking confirmed: ${b.course.title} (${b.ref})` : `Your booking form: ${b.course.title} (${b.ref})`;
      const payLink = b.status === "PARTIAL" && balance > 0 ? `${this.site()}/pay/${b.id}` : "";
      const lines = [
        `Hello ${first},`,
        reason === "payment" ? `Thank you. We have received your payment for ${b.course.title}.` : `Thank you for booking ${b.course.title} with ${s.siteName}.`,
        reason === "request" && balance > 0 ? `Payment is still to be made. Our team will contact you to arrange it, or call us on ${s.phone1}.` : "",
        `Your invoice and booking form are attached as PDFs. Please keep them for your records.`,
        `Reference: ${b.ref}`,
        b.preferredDate ? `Date: ${b.preferredDate}` : "",
        `Paid: ${gbp(b.amountPaidPence)} of ${gbp(b.totalPence)}`,
        balance > 0 ? `Left to pay: ${gbp(balance)}${payLink ? `. Pay here: ${payLink}` : ""}` : "",
        `Questions? Call ${s.phone1}${s.email ? ` or email ${s.email}` : ""}.`,
        s.siteName,
      ].filter(Boolean);

      const html = `<!doctype html><html><body style="margin:0;background:#f3f6f9;font-family:Arial,Helvetica,sans-serif;color:#33404d">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-top:4px solid #0065bd">
<tr><td style="padding:26px 32px 10px">${logo ? `<img src="cid:lcc-logo" alt="${esc(s.siteName)}" height="46" style="display:block;height:46px;width:auto;border:0">` : `<span style="font-size:20px;font-weight:bold;color:#193d68">${esc(s.siteName)}</span>`}</td></tr>
<tr><td style="padding:8px 32px 6px"><h1 style="margin:0;font-size:21px;color:#193d68">${esc(subject)}</h1></td></tr>
<tr><td style="padding:10px 32px;font-size:15px;line-height:1.6">
<p style="margin:0 0 12px">Hello ${esc(first)},</p>
<p style="margin:0 0 12px">${reason === "payment" ? `Thank you. We have received your payment for <b>${esc(b.course.title)}</b>.` : `Thank you for booking <b>${esc(b.course.title)}</b> with ${esc(s.siteName)}.`} Your <b>invoice</b> and <b>booking form</b> are attached as PDFs. Please keep them for your records.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #dfe5ea;font-size:14px">
<tr><td style="padding:9px 0;color:#6b7785;width:42%">Reference</td><td style="padding:9px 0;font-weight:bold;color:#0065bd">${esc(b.ref)}</td></tr>
${b.preferredDate ? `<tr><td style="padding:9px 0;color:#6b7785;border-top:1px solid #eef2f5">Date</td><td style="padding:9px 0;border-top:1px solid #eef2f5">${esc(b.preferredDate)}</td></tr>` : ""}
<tr><td style="padding:9px 0;color:#6b7785;border-top:1px solid #eef2f5">Paid</td><td style="padding:9px 0;border-top:1px solid #eef2f5">${gbp(b.amountPaidPence)} of ${gbp(b.totalPence)}</td></tr>
${balance > 0 ? `<tr><td style="padding:9px 0;color:#6b7785;border-top:1px solid #eef2f5">Left to pay</td><td style="padding:9px 0;border-top:1px solid #eef2f5;font-weight:bold">${gbp(balance)}</td></tr>` : ""}
</table>
${reason === "request" && balance > 0 ? `<p style="margin:18px 0 0;padding:12px 14px;background:#fff7e6;border-left:3px solid #d98e04">Payment is still to be made. Our team will contact you to arrange it, or call us on <b>${esc(s.phone1)}</b>.</p>` : ""}
${payLink ? `<p style="margin:18px 0 0"><a href="${esc(payLink)}" style="display:inline-block;background:#0065bd;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px">Pay the balance</a></p>` : ""}
${b.course.formType === "HSE" ? `<p style="margin:18px 0 0;font-weight:bold;color:#193d68">Please bring a valid passport or driving licence on the day of your test, the same ID you gave on the form.</p>` : ""}
<p style="margin:18px 0 0">Questions? Call <a href="tel:${esc(s.phone1.replace(/\s/g, ""))}" style="color:#0065bd">${esc(s.phone1)}</a>${s.email ? ` or email <a href="mailto:${esc(s.email)}" style="color:#0065bd">${esc(s.email)}</a>` : ""}.</p>
</td></tr>
<tr><td style="padding:22px 32px;border-top:1px solid #dfe5ea;font-size:12px;color:#6b7785">${esc(s.siteName)}, ${esc(s.address)}<br>${esc(s.companyLine)}</td></tr>
</table></td></tr></table></body></html>`;

      await this.mailer().sendMail({
        from: process.env.MAIL_FROM || `"${s.siteName}" <${process.env.SMTP_USER}>`,
        to: b.email,
        replyTo: s.email || undefined,
        bcc: process.env.MAIL_COPY_TO || undefined,
        subject,
        text: lines.join("\n\n"),
        html,
        attachments: [
          // The logo travels inside the email (cid), so it shows even when the website address is not reachable
          ...(logo ? [{ filename: "logo.png", content: Buffer.from(logo), contentType: "image/png", cid: "lcc-logo", contentDisposition: "inline" as const }] : []),
          { filename: `Invoice ${invoiceNumber(b.ref)}.pdf`, content: invoice, contentType: "application/pdf" },
          { filename: `Booking form ${b.ref}.pdf`, content: pdf, contentType: "application/pdf" },
        ],
      });
      await this.db.booking.update({ where: { id: b.id }, data: { emailedAt: new Date() } });
      this.log.log(`Booking form ${b.ref} emailed to ${b.email}`);
      return { ok: true };
    } catch (e) {
      this.log.warn(`Booking email failed: ${(e as Error).message}`);
      return { ok: false, error: "The email could not be sent. Check the SMTP settings." };
    }
  }
}
