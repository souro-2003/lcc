import { Injectable, Logger } from "@nestjs/common";
import nodemailer, { type Transporter } from "nodemailer";
import { PrismaService } from "../prisma.service";
import { DEFAULT_SETTINGS } from "../util";

// Confirmation email to the candidate after an SSP pre-registration.
// No personal documents or ID numbers are sent by email; only the reference and the course.
// Uses the same SMTP settings as the booking emails. Without them nothing is sent.

const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
const DELIVERY: Record<string, string> = { CLASSROOM: "Classroom, at our Southall training centre", REMOTE: "Remote, live online with a tutor" };

@Injectable()
export class SspMail {
  private readonly log = new Logger("SspMail");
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

  private async getLogo() {
    if (this.logo) return this.logo;
    try {
      const res = await fetch(`${this.site()}/lcc_logo.png`, { signal: AbortSignal.timeout(5000) });
      if (res.ok) this.logo = new Uint8Array(await res.arrayBuffer());
    } catch {
      // The email shows the company name instead
    }
    return this.logo;
  }

  private async settings() {
    const rows = await this.db.setting.findMany();
    return { ...(DEFAULT_SETTINGS as Record<string, string>), ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  }

  async send(id: string, again = false) {
    if (!this.ready()) {
      this.log.warn("SSP confirmation email not sent: SMTP settings are missing");
      return { ok: false, error: "Email is not set up yet. Add the SMTP settings to the API." };
    }
    try {
      const r = await this.db.sspRegistration.findUnique({ where: { id } });
      if (!r?.email) return { ok: false, error: "Entry not found" };
      const s = await this.settings();
      const logo = await this.getLogo();
      const first = r.firstName.trim();
      const when = r.createdAt.toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
      const subject = `Registration received: ${r.courseTitle} (${r.ref})`;
      const phone = s.phone1 || "";
      const tel = phone.replace(/\s/g, "");
      const wa = (s.whatsapp || phone).replace(/[^\d]/g, "").replace(/^0/, "44");

      const row = (k: string, v: string, firstRow = false) =>
        `<tr><td style="padding:12px 0;${firstRow ? "" : "border-top:1px solid #e6ecf1;"}color:#6b7785;font-size:14px;width:38%;vertical-align:top">${esc(k)}</td><td style="padding:12px 0;${firstRow ? "" : "border-top:1px solid #e6ecf1;"}color:#193d68;font-size:14px;font-weight:bold;vertical-align:top">${esc(v)}</td></tr>`;
      const step = (n: number, title: string, body: string) => `
<tr><td style="padding:0 0 16px;vertical-align:top;width:44px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="32" height="32" align="center" style="width:32px;height:32px;border-radius:16px;background:#0065bd;color:#ffffff;font-weight:bold;font-size:14px;line-height:32px">${n}</td></tr></table>
</td><td style="padding:2px 0 16px;vertical-align:top">
  <p style="margin:0;font-size:15px;font-weight:bold;color:#193d68">${title}</p>
  <p style="margin:3px 0 0;font-size:14px;line-height:1.55;color:#55616e">${body}</p>
</td></tr>`;

      const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#eef3f7;font-family:Arial,Helvetica,sans-serif;color:#33404d">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">Your reference is ${esc(r.ref)}. Learning Connect will review your registration and contact you.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f7"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:6px;overflow:hidden;box-shadow:0 6px 24px rgba(25,61,104,0.10)">

<tr><td align="center" style="padding:26px 32px 22px;background:#ffffff">
  ${logo ? `<img src="cid:lcc-logo" alt="${esc(s.siteName)}" height="58" style="display:block;height:58px;width:auto;border:0;margin:0 auto">` : `<span style="font-size:22px;font-weight:bold;color:#193d68">${esc(s.siteName)}</span>`}
</td></tr>

<tr><td align="center" bgcolor="#0b4f94" style="background:#0b4f94;background-image:linear-gradient(135deg,#0065bd 0%,#193d68 100%);padding:40px 32px 44px">
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr><td width="64" height="64" align="center" style="width:64px;height:64px;border-radius:32px;background:#ffffff;color:#2f7d5b;font-size:34px;font-weight:bold;line-height:64px">&#10003;</td></tr></table>
  <p style="margin:20px 0 0;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#bcd6ee;font-weight:bold">CITB Site Safety Plus</p>
  <h1 style="margin:8px 0 0;font-size:28px;line-height:1.25;color:#ffffff">Thank you, ${esc(first)}!</h1>
  <p style="margin:10px 0 0;font-size:16px;line-height:1.5;color:#e3eef8">Your course pre-registration has been received.</p>
</td></tr>

<tr><td style="padding:0 32px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:-24px;background:#ffffff;border:1px solid #d7e3ee;border-radius:6px">
    <tr><td align="center" style="padding:18px 16px">
      <p style="margin:0;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#6b7785">Your reference</p>
      <p style="margin:6px 0 0;font-size:26px;font-weight:bold;letter-spacing:2px;color:#0065bd;font-family:'Courier New',Courier,monospace">${esc(r.ref)}</p>
      <p style="margin:6px 0 0;font-size:13px;color:#6b7785">Please keep this for your records</p>
    </td></tr>
  </table>
</td></tr>

<tr><td style="padding:28px 32px 6px">
  <h2 style="margin:0 0 8px;font-size:17px;color:#193d68">Your registration</h2>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    ${row("Course", r.courseTitle, true)}
    ${row("Delivery", DELIVERY[r.deliveryMethod] ?? r.deliveryMethod)}
    ${row("Name", [r.firstName, r.middleName, r.lastName].filter(Boolean).join(" "))}
    ${row("Submitted", `${when} (UK time)`)}
  </table>
</td></tr>

<tr><td style="padding:22px 32px 8px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f8fb;border-radius:6px"><tr><td style="padding:22px 22px 8px">
    <h2 style="margin:0 0 16px;font-size:17px;color:#193d68">What happens next</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${step(1, "We review your registration", "Our team checks your details and documents.")}
      ${step(2, "We contact you", "We call or email you to confirm your place, course dates and delivery arrangements.")}
      ${step(3, "Bring your original photo ID", "You must show your original photographic ID before the course starts.")}
    </table>
  </td></tr></table>
</td></tr>

<tr><td style="padding:16px 32px 4px">
  <p style="margin:0;padding:14px 16px;background:#fff8e8;border-left:4px solid #d98e04;font-size:14px;line-height:1.55;color:#5c4a1f">
    This is a pre-registration. Your place is confirmed only after confirmation from Learning Connect.
  </p>
</td></tr>

<tr><td align="center" style="padding:26px 32px 30px">
  <p style="margin:0 0 14px;font-size:15px;color:#33404d">Questions about your registration?</p>
  <div style="text-align:center">
    ${phone ? `<a href="tel:${esc(tel)}" style="display:inline-block;margin:4px;background:#0065bd;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 22px;border-radius:4px;white-space:nowrap">Call ${esc(phone)}</a>` : ""}
    ${wa ? `<a href="https://wa.me/${esc(wa)}" style="display:inline-block;margin:4px;background:#25d366;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 22px;border-radius:4px;white-space:nowrap">WhatsApp us</a>` : ""}
  </div>
  ${s.email ? `<p style="margin:14px 0 0;font-size:14px;color:#6b7785">or email <a href="mailto:${esc(s.email)}" style="color:#0065bd">${esc(s.email)}</a></p>` : ""}
  ${s.hours ? `<p style="margin:6px 0 0;font-size:13px;color:#8a95a1">Open ${esc(s.hours)}</p>` : ""}
</td></tr>

<tr><td align="center" style="padding:22px 32px 26px;background:#193d68;color:#bcd0e3;font-size:12px;line-height:1.6">
  <p style="margin:0;color:#ffffff;font-weight:bold;font-size:13px">${esc(s.siteName)}</p>
  <p style="margin:4px 0 0">${esc(s.address)}</p>
  <p style="margin:4px 0 0"><a href="${esc(this.site())}" style="color:#bcd6ee">${esc(this.site().replace(/^https?:\/\//, ""))}</a></p>
  <p style="margin:10px 0 0;color:#8ea8c2">${esc(s.companyLine)}</p>
</td></tr>

</table>
<p style="margin:16px 0 0;font-size:11px;color:#8a95a1">You are receiving this email because you submitted a course pre-registration on our website.</p>
</td></tr></table>
</body></html>`;

      const text = [
        `Thank you, ${first}!`,
        "Your course pre-registration has been received.",
        `Reference: ${r.ref}`,
        `Course: ${r.courseTitle}`,
        `Delivery: ${DELIVERY[r.deliveryMethod] ?? r.deliveryMethod}`,
        `Submitted: ${when} (UK time)`,
        "What happens next: we review your registration, then contact you to confirm your place, dates and delivery. You must show your original photographic ID before the course.",
        "This is a pre-registration. Your place is confirmed only after confirmation from Learning Connect.",
        `Questions? Call ${phone}${s.email ? ` or email ${s.email}` : ""}.`,
        s.siteName,
      ].join("\n\n");

      await this.mailer().sendMail({
        from: process.env.MAIL_FROM || `"${s.siteName}" <${process.env.SMTP_USER}>`,
        to: r.email,
        replyTo: s.email || undefined,
        bcc: process.env.MAIL_COPY_TO || undefined,
        subject,
        text,
        html,
        attachments: logo ? [{ filename: "logo.png", content: Buffer.from(logo), contentType: "image/png", cid: "lcc-logo", contentDisposition: "inline" as const }] : [],
      });
      await this.db.sspAudit.create({ data: { sspId: r.id, action: "Email sent", detail: `${again ? "Confirmation sent again" : "Confirmation"} to ${r.email}` } }).catch(() => undefined);
      this.log.log(`SSP confirmation ${r.ref} emailed to ${r.email}`);
      return { ok: true };
    } catch (e) {
      this.log.warn(`SSP confirmation email failed: ${(e as Error).message}`);
      await this.db.sspAudit.create({ data: { sspId: id, action: "Email failed", detail: "Confirmation email could not be sent" } }).catch(() => undefined);
      return { ok: false, error: "The email could not be sent. Check the SMTP settings." };
    }
  }
}
