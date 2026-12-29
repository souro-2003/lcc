import { Injectable, Logger } from "@nestjs/common";
import { randomBytes } from "crypto";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma.service";
import { clean, DEFAULT_SETTINGS, isOn, ukEndOfDay } from "../util";
import {
  certKindFor,
  COURSES,
  DECLARATION_TEXT,
  DECLARATION_VERSION,
  DELIVERY,
  readForm,
  SCHEMA_VERSION,
  STEP_OF,
  UPLOADS,
  validate,
  type UploadKind,
} from "./ssp-form";
import { sspPdf } from "./ssp-pdf";
import { SspMail } from "./ssp-mail";

type Body = Record<string, unknown>;

export const SSP_STATUSES = ["NEW", "REVIEWED", "CONFIRMED", "CANCELLED"] as const;
// Uploads never attached to a registration are removed after this long
const UNUSED_MS = 24 * 60 * 60 * 1000;

function makeRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "SSP-" + Array.from(randomBytes(6), (b) => chars[b % chars.length]).join("");
}

// What the file really is, from its first bytes (the file name alone is not trusted)
export function fileType(buf: Buffer) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length > 5 && buf.subarray(0, 5).toString() === "%PDF-") return "application/pdf";
  return "";
}
const EXT_OK: Record<string, string[]> = { "image/jpeg": ["jpg", "jpeg"], "image/png": ["png"], "application/pdf": ["pdf"] };

export type SspFilters = { status?: string; course?: string; delivery?: string; batch?: string; from?: string; to?: string; q?: string; deleted?: string };

@Injectable()
export class SspService {
  private readonly log = new Logger("SSP");
  private logo: Uint8Array | null = null;

  constructor(
    private readonly db: PrismaService,
    private readonly mail: SspMail
  ) {}

  courses() {
    return COURSES.map((title) => ({ id: title, title }));
  }

  // One uploaded file, kept exactly as sent. Checked by content, extension and size.
  async upload(file: { buffer: Buffer; originalname: string } | undefined, kindRaw: unknown) {
    const kind = String(kindRaw ?? "") as UploadKind;
    const rule = UPLOADS[kind];
    if (!rule) return { ok: false, error: "Unknown upload" };
    if (!file?.buffer?.length) return { ok: false, error: "Please choose a file" };
    const type = fileType(file.buffer);
    const ext = (file.originalname.split(".").pop() ?? "").toLowerCase();
    if (!type || !EXT_OK[type].includes(ext)) return { ok: false, error: "Please upload a JPG, JPEG, PNG or PDF file" };
    if (file.buffer.length > rule.max) {
      return { ok: false, error: `The file is too large. The limit is ${rule.max >= 1024 * 1024 * 5 ? `${rule.max / 1024 / 1024} MB` : `${rule.max / 1024} KB`}.` };
    }
    await this.db.sspDocument.deleteMany({ where: { sspId: null, createdAt: { lt: new Date(Date.now() - UNUSED_MS) } } }).catch(() => undefined);
    const doc = await this.db.sspDocument.create({
      data: { kind, filename: clean(file.originalname, 200) || `file.${ext}`, mimeType: type, size: file.buffer.length, data: new Uint8Array(file.buffer) },
      select: { id: true, kind: true, filename: true, size: true },
    });
    return { ok: true, doc };
  }

  // Public form. Every applicable box is checked here as well as in the browser.
  async register(input: Body) {
    // Hidden box that people never see; only robots fill it in
    if (clean(input.website)) return { ok: true, ref: makeRef() };

    // A repeated click or retry of the same form returns the entry already saved
    const key = clean(input.submissionKey, 60);
    if (key) {
      const done = await this.db.sspRegistration.findUnique({ where: { submissionKey: key }, select: { ref: true } });
      if (done) return { ok: true, ref: done.ref };
    }

    const f = readForm(input);
    // Only the uploads this course needs: an upload left from an earlier course choice is not attached
    const wanted = new Set<string>(["ID", certKindFor(f.top.courseTitle)].filter(Boolean));
    const ids = Array.isArray(input.documents) ? input.documents.map((d) => clean(d, 40)).filter(Boolean).slice(0, 6) : [];
    const found = ids.length
      ? await this.db.sspDocument.findMany({ where: { id: { in: ids }, sspId: null }, select: { id: true, kind: true, createdAt: true } })
      : [];
    // The newest file of each kind counts
    const docs = [...found].sort((x, y) => +y.createdAt - +x.createdAt).filter((d, i, all) => wanted.has(d.kind) && all.findIndex((o) => o.kind === d.kind) === i);

    const errors = validate(f, docs);
    if (Object.keys(errors).length) {
      const step = Math.min(...Object.keys(errors).map((k) => STEP_OF[k] ?? 4));
      return { ok: false, errors, step };
    }

    const now = new Date();
    for (let attempt = 0; ; attempt++) {
      try {
        const row = await this.db.$transaction(async (tx) => {
          const r = await tx.sspRegistration.create({
            data: {
              ...f.top,
              courseId: "",
              ref: makeRef(),
              answers: f.answers as unknown as Prisma.InputJsonValue,
              schemaVersion: SCHEMA_VERSION,
              declarationAccepted: true,
              declarationVersion: DECLARATION_VERSION,
              declarationText: DECLARATION_TEXT,
              declaredAt: now,
              submissionKey: key || null,
            },
            select: { id: true, ref: true },
          });
          if (docs.length) await tx.sspDocument.updateMany({ where: { id: { in: docs.map((d) => d.id) }, sspId: null }, data: { sspId: r.id } });
          await tx.sspAudit.create({ data: { sspId: r.id, action: "Submitted", detail: `${docs.length} file(s) attached` } });
          return r;
        });
        // Confirmation email to the candidate. Sent in the background, so a slow mail server never holds up the form.
        void this.mail.send(row.id).catch(() => undefined);
        return { ok: true, ref: row.ref };
      } catch (e) {
        const code = (e as { code?: string; meta?: { target?: string[] } }).code;
        // Same form sent twice at the same moment: return the one that was saved
        if (code === "P2002" && key) {
          const done = await this.db.sspRegistration.findUnique({ where: { submissionKey: key }, select: { ref: true } });
          if (done) return { ok: true, ref: done.ref };
        }
        if (code !== "P2002" || attempt >= 4) throw e;
      }
    }
  }

  // Admin list with filters. Deleted entries only show in their own list.
  list(f: SspFilters = {}) {
    const where: Prisma.SspRegistrationWhereInput = { deletedAt: f.deleted === "1" ? { not: null } : null };
    if (f.status && (SSP_STATUSES as readonly string[]).includes(f.status)) where.status = f.status;
    if (f.course) where.courseTitle = f.course;
    if (f.delivery && DELIVERY.includes(f.delivery)) where.deliveryMethod = f.delivery;
    if (f.batch === "none") where.batch = "";
    else if (f.batch) where.batch = { contains: f.batch.trim(), mode: "insensitive" };
    const day = /^\d{4}-\d{2}-\d{2}$/;
    const created: Prisma.DateTimeFilter = {};
    if (f.from && day.test(f.from)) created.gte = new Date(ukEndOfDay(f.from).getTime() - 24 * 60 * 60 * 1000 + 1);
    if (f.to && day.test(f.to)) created.lte = ukEndOfDay(f.to);
    if (created.gte || created.lte) where.createdAt = created;
    const term = (f.q ?? "").trim();
    if (term) {
      const parts = term.split(/\s+/);
      where.AND = parts.map((p) => ({
        OR: [
          { firstName: { contains: p, mode: "insensitive" as const } },
          { middleName: { contains: p, mode: "insensitive" as const } },
          { lastName: { contains: p, mode: "insensitive" as const } },
          { email: { contains: p, mode: "insensitive" as const } },
          { phone: { contains: p } },
          { ref: { contains: p, mode: "insensitive" as const } },
        ],
      }));
    }
    return this.db.sspRegistration.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 2000,
      omit: { answers: true, declarationText: true },
      include: { _count: { select: { documents: true } } },
    });
  }

  // Batch names already used, for the filter and the batch box
  async batches() {
    const rows = await this.db.sspRegistration.findMany({ where: { batch: { not: "" } }, select: { batch: true }, distinct: ["batch"], orderBy: { batch: "asc" } });
    return rows.map((r) => r.batch);
  }

  one(id: string) {
    return this.db.sspRegistration.findUnique({
      where: { id },
      include: {
        documents: { select: { id: true, kind: true, filename: true, mimeType: true, size: true, createdAt: true }, orderBy: { createdAt: "asc" } },
        audit: { orderBy: { createdAt: "desc" }, take: 100 },
      },
    });
  }

  private audit(sspId: string, action: string, detail = "") {
    return this.db.sspAudit.create({ data: { sspId, action, detail: detail.slice(0, 1000) } }).catch(() => undefined);
  }

  async update(id: string, body: Body) {
    const before = await this.db.sspRegistration.findUnique({ where: { id }, select: { status: true, batch: true, adminNotes: true, contacted: true } });
    if (!before) return { ok: false };
    const status = clean(body.status, 20).toUpperCase();
    const data = {
      adminNotes: clean(body.adminNotes, 5000),
      contacted: isOn(body.contacted),
      batch: clean(body.batch, 120),
      ...((SSP_STATUSES as readonly string[]).includes(status) ? { status } : {}),
    };
    await this.db.sspRegistration.update({ where: { id }, data });
    const changes: string[] = [];
    if (data.status && data.status !== before.status) changes.push(`review status ${before.status} to ${data.status}`);
    if (data.batch !== before.batch) changes.push(`batch "${before.batch || "none"}" to "${data.batch || "none"}"`);
    if (data.contacted !== before.contacted) changes.push(data.contacted ? "marked contacted" : "marked not contacted");
    if (data.adminNotes !== before.adminNotes) changes.push("internal notes changed");
    if (changes.length) await this.audit(id, "Updated", changes.join(", "));
    return { ok: true };
  }

  // Moves the entry and its website-stored documents to Deleted entries. Can be restored.
  async softDelete(id: string) {
    const r = await this.db.sspRegistration.updateMany({ where: { id, deletedAt: null }, data: { deletedAt: new Date() } });
    if (r.count) await this.audit(id, "Deleted", "Moved to Deleted entries");
    return { ok: true, done: r.count === 1 };
  }

  async restore(id: string) {
    const r = await this.db.sspRegistration.updateMany({ where: { id, deletedAt: { not: null } }, data: { deletedAt: null } });
    if (r.count) await this.audit(id, "Restored", "Brought back from Deleted entries");
    return { ok: true, done: r.count === 1 };
  }

  // Permanent removal, only from Deleted entries, with its own confirmation in the admin panel
  async purge(id: string) {
    const r = await this.db.sspRegistration.deleteMany({ where: { id, deletedAt: { not: null } } });
    return { ok: true, done: r.count === 1 };
  }

  // Original file, as uploaded, with a clear file name for saving
  async file(docId: string) {
    const d = await this.db.sspDocument.findUnique({ where: { id: docId }, include: { ssp: { select: { id: true, firstName: true, middleName: true, lastName: true } } } });
    if (!d || !d.ssp) return null;
    const name = [d.ssp.firstName, d.ssp.middleName, d.ssp.lastName].filter(Boolean).join(" ").replace(/[^\p{L}\p{N} .'-]/gu, "").trim() || "Candidate";
    const ext = (d.filename.split(".").pop() ?? "").toLowerCase() || (d.mimeType === "application/pdf" ? "pdf" : "jpg");
    const label = d.kind === "ID" ? "ID" : "Existing Certificate";
    await this.audit(d.ssp.id, "Downloaded", `${label}: ${d.filename}`);
    return { data: Buffer.from(d.data), mimeType: d.mimeType, filename: `${label} - ${name}.${ext}`, original: d.filename };
  }

  private async getLogo() {
    if (this.logo) return this.logo;
    try {
      const site = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
      const res = await fetch(`${site}/lcc_logo.png`, { signal: AbortSignal.timeout(5000) });
      if (res.ok) this.logo = new Uint8Array(await res.arrayBuffer());
    } catch {
      // The PDF falls back to the company name
    }
    return this.logo;
  }

  // The complete registration PDF, made fresh from the saved record each time
  async pdf(id: string) {
    const r = await this.db.sspRegistration.findUnique({ where: { id }, include: { documents: { select: { kind: true, filename: true, size: true, mimeType: true, data: true }, orderBy: { createdAt: "asc" } } } });
    if (!r) return null;
    const line = await this.db.setting.findUnique({ where: { key: "companyLine" } });
    // Phone photos are turned the right way up for the PDF (the original file is not changed)
    const documents = await Promise.all(
      r.documents.map(async (d) => {
        if (!d.mimeType.startsWith("image/")) return d;
        try {
          const sharp = (await import("sharp")).default;
          const data = await sharp(Buffer.from(d.data), { limitInputPixels: 80_000_000 }).rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
          return { ...d, mimeType: "image/jpeg", data: new Uint8Array(data) };
        } catch {
          return d;
        }
      })
    );
    const pdf = await sspPdf({ ...r, documents }, line?.value || DEFAULT_SETTINGS.companyLine, await this.getLogo());
    const name = [r.firstName, r.middleName, r.lastName].filter(Boolean).join(" ").replace(/[^\p{L}\p{N} .'-]/gu, "").trim();
    await this.audit(r.id, "Downloaded", "Registration PDF");
    return { pdf: Buffer.from(pdf), filename: `Registration - ${r.ref} - ${name} - ${r.courseTitle}.pdf` };
  }
}
