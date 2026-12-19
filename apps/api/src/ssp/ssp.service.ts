import { Injectable } from "@nestjs/common";
import { randomBytes } from "crypto";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma.service";
import { clean, isOn, ukEndOfDay } from "../util";

type Body = Record<string, unknown>;

export const SSP_STATUSES = ["NEW", "CONFIRMED", "CANCELLED"] as const;
const DELIVERY = ["CLASSROOM", "REMOTE"];
const PUBLICATION = ["ELECTRONIC", "PHYSICAL"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

function makeRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "SSP-" + Array.from(randomBytes(6), (b) => chars[b % chars.length]).join("");
}

// Age in whole years on today's UK date
function ageOn(dob: string) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  const [y, m, d] = dob.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
}

export type SspFilters = { status?: string; course?: string; delivery?: string; contacted?: string; from?: string; to?: string; q?: string };

@Injectable()
export class SspService {
  constructor(private readonly db: PrismaService) {}

  // Courses a candidate can pre-register for: the CITB courses, or every course if there are none
  async courses() {
    const citb = await this.db.course.findMany({
      where: { isActive: true, category: "CITB" },
      select: { id: true, title: true, type: true },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    });
    if (citb.length) return citb;
    return this.db.course.findMany({ where: { isActive: true }, select: { id: true, title: true, type: true }, orderBy: [{ sortOrder: "asc" }] });
  }

  // Public form. Every required box is checked here as well as in the browser.
  async register(input: Body) {
    // Hidden box that people never see; only robots fill it in
    if (clean(input.website)) return { ok: true, ref: makeRef() };

    const v = {
      courseId: clean(input.courseId, 60),
      deliveryMethod: clean(input.deliveryMethod, 20).toUpperCase(),
      firstName: clean(input.firstName, 80),
      middleName: clean(input.middleName, 80),
      lastName: clean(input.lastName, 80),
      dateOfBirth: clean(input.dateOfBirth, 10),
      email: clean(input.email, 200).toLowerCase(),
      phone: clean(input.phone, 40),
      address1: clean(input.address1, 200),
      address2: clean(input.address2, 200),
      city: clean(input.city, 100),
      county: clean(input.county, 100),
      postcode: clean(input.postcode, 12).toUpperCase(),
      country: clean(input.country, 80),
      publication: clean(input.publication, 20).toUpperCase() || "ELECTRONIC",
    };

    const errors: Record<string, string> = {};
    const course = v.courseId ? await this.db.course.findFirst({ where: { id: v.courseId, isActive: true }, select: { id: true, title: true } }) : null;
    if (!course) errors.courseId = "Please choose your course";
    if (!DELIVERY.includes(v.deliveryMethod)) errors.deliveryMethod = "Please choose classroom or remote";
    if (!v.firstName) errors.firstName = "Please enter your first name";
    if (!v.lastName) errors.lastName = "Please enter your last name";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.dateOfBirth)) errors.dateOfBirth = "Please enter your date of birth";
    else {
      const age = ageOn(v.dateOfBirth);
      if (age < 16 || age > 100) errors.dateOfBirth = "Please check your date of birth";
    }
    if (!EMAIL.test(v.email)) errors.email = "Please enter a valid email address";
    if (v.phone.replace(/\D/g, "").length < 9) errors.phone = "Please enter a valid mobile number";
    if (!v.address1) errors.address1 = "Please enter your street address";
    if (!v.city) errors.city = "Please enter your town or city";
    if (!v.postcode) errors.postcode = "Please enter your postcode";
    else if (/^united kingdom$/i.test(v.country) && !UK_POSTCODE.test(v.postcode)) errors.postcode = "Please enter a valid UK postcode";
    if (!v.country) errors.country = "Please choose your country";
    if (!PUBLICATION.includes(v.publication)) errors.publication = "Please choose how you want your certificate";
    if (Object.keys(errors).length) return { ok: false, errors };

    const row = await this.db.sspRegistration.create({
      data: { ...v, courseId: course!.id, courseTitle: course!.title, ref: makeRef() },
      select: { ref: true },
    });
    return { ok: true, ref: row.ref };
  }

  // Admin list with filters
  list(f: SspFilters = {}) {
    const where: Prisma.SspRegistrationWhereInput = {};
    if (f.status && (SSP_STATUSES as readonly string[]).includes(f.status)) where.status = f.status;
    if (f.course) where.courseId = f.course;
    if (f.delivery && DELIVERY.includes(f.delivery)) where.deliveryMethod = f.delivery;
    if (f.contacted === "yes") where.contacted = true;
    if (f.contacted === "no") where.contacted = false;
    const day = /^\d{4}-\d{2}-\d{2}$/;
    const created: Prisma.DateTimeFilter = {};
    if (f.from && day.test(f.from)) created.gte = new Date(ukEndOfDay(f.from).getTime() - 24 * 60 * 60 * 1000 + 1);
    if (f.to && day.test(f.to)) created.lte = ukEndOfDay(f.to);
    if (created.gte || created.lte) where.createdAt = created;
    const term = (f.q ?? "").trim();
    if (term) {
      where.OR = [
        { firstName: { contains: term, mode: "insensitive" } },
        { lastName: { contains: term, mode: "insensitive" } },
        { email: { contains: term, mode: "insensitive" } },
        { phone: { contains: term } },
        { postcode: { contains: term, mode: "insensitive" } },
        { ref: { contains: term, mode: "insensitive" } },
      ];
    }
    return this.db.sspRegistration.findMany({ where, orderBy: { createdAt: "desc" }, take: 2000 });
  }

  one(id: string) {
    return this.db.sspRegistration.findUnique({ where: { id } });
  }

  async update(id: string, body: Body) {
    const status = clean(body.status, 20).toUpperCase();
    await this.db.sspRegistration.update({
      where: { id },
      data: {
        adminNotes: clean(body.adminNotes, 5000),
        contacted: isOn(body.contacted),
        ...((SSP_STATUSES as readonly string[]).includes(status) ? { status } : {}),
      },
    });
    return { ok: true };
  }

  async remove(id: string) {
    await this.db.sspRegistration.deleteMany({ where: { id } });
    return { ok: true };
  }
}
