import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { PrismaService } from "./prisma.service";

// One-time updates of saved contact details (December 2026): address without "G04", the 020 number removed,
// and the GQA logo taken off the home page. It runs once; later changes made in admin are kept.
const DONE_KEY = "_update_contact_2026_12";
const OLD_ADDRESS = "G04, Unit 3, Pure Life, 399 Uxbridge Road, Southall, Middlesex, UB1 3EJ";
const NEW_ADDRESS = "Unit 3, Pure Life, 399 Uxbridge Road, Southall, Middlesex, UB1 3EJ";
// Address written by the first version of this update; replaced by the one above
const SHORT_ADDRESS = "399 Uxbridge Rd, London UB1 3EJ, United Kingdom";
const DONE_KEY_2 = "_update_address_2026_12b";
const DONE_KEY_3 = "_update_map_2026_12c";
const DONE_KEY_4 = "_update_hours_2026_12d";
const DONE_KEY_5 = "_update_hse_form_2026_12e";
const DONE_KEY_6 = "_update_listing_2026_12f";
const DONE_KEY_7 = "_update_geo_2026_12g";
const LISTING_URL = "https://www.google.com/maps?cid=2743066100600411182";
const MAP_LISTING = "Learning Connect Construction, 399 Uxbridge Rd, London UB1 3EJ";
const OLD_PHONE = "020 3745 5558";

@Injectable()
export class SettingsUpdate implements OnApplicationBootstrap {
  private readonly log = new Logger("Settings");
  constructor(private readonly db: PrismaService) {}

  async onApplicationBootstrap() {
    await this.contactUpdate();
    await this.addressUpdate();
    await this.mapUpdate();
    await this.hoursUpdate();
    await this.hseFormUpdate();
    await this.listingUpdate();
    await this.geoUpdate();
  }

  // Exact map position of the Learning Connect Construction listing (the old one pointed at the building next door)
  private async geoUpdate() {
    try {
      if (await this.db.setting.findUnique({ where: { key: DONE_KEY_7 } })) return;
      const rows = Object.fromEntries((await this.db.setting.findMany({ where: { key: { in: ["geoLat", "geoLng"] } } })).map((r) => [r.key, r.value.trim()]));
      const set = (key: string, value: string) => this.db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
      const jobs = [];
      const old = (!rows.geoLat || rows.geoLat === "51.5096887") && (!rows.geoLng || rows.geoLng === "-0.3490803");
      if (old) jobs.push(set("geoLat", "51.5095585"), set("geoLng", "-0.3498261"));
      jobs.push(this.db.setting.create({ data: { key: DONE_KEY_7, value: new Date().toISOString() } }));
      await this.db.$transaction(jobs);
    } catch (e) {
      this.log.warn(`Could not update the map position: ${(e as Error).message}`);
    }
  }

  // Google links go to the exact Learning Connect Construction listing, not a text search
  // (a search opens the other "Learning Connect" listing in the same building)
  private async listingUpdate() {
    try {
      if (await this.db.setting.findUnique({ where: { key: DONE_KEY_6 } })) return;
      const row = await this.db.setting.findUnique({ where: { key: "googleReviewsUrl" } });
      const jobs = [];
      if (!row || !row.value.trim() || /maps\/search\//.test(row.value)) {
        jobs.push(this.db.setting.upsert({ where: { key: "googleReviewsUrl" }, update: { value: LISTING_URL }, create: { key: "googleReviewsUrl", value: LISTING_URL } }));
      }
      jobs.push(this.db.setting.create({ data: { key: DONE_KEY_6, value: new Date().toISOString() } }));
      await this.db.$transaction(jobs);
    } catch (e) {
      this.log.warn(`Could not update the Google listing link: ${(e as Error).message}`);
    }
  }

  // The CITB Health, Safety and Environment Test gets the full booking form and the £150 training fee
  private async hseFormUpdate() {
    try {
      if (await this.db.setting.findUnique({ where: { key: DONE_KEY_5 } })) return;
      const courses = await this.db.course.findMany({ select: { id: true, slug: true, title: true, trainingPence: true } });
      const hse = courses.filter(
        (c) => c.slug === "citb-hse-test" || (/health,?\s*safety\s*(and|&)\s*environment(al)?\s*test|hs&?e\s*test/i.test(c.title) && !/revision/i.test(c.title))
      );
      await this.db.$transaction([
        ...hse.map((c) => this.db.course.update({ where: { id: c.id }, data: { formType: "HSE", trainingPence: c.trainingPence || 15000 } })),
        this.db.setting.create({ data: { key: DONE_KEY_5, value: new Date().toISOString() } }),
      ]);
      if (hse.length) this.log.log(`Full HS&E booking form turned on for: ${hse.map((c) => c.title).join(", ")}`);
    } catch (e) {
      this.log.warn(`Could not turn on the HS&E booking form: ${(e as Error).message}`);
    }
  }

  // Opening hours now 9am to 5pm (the days stay the same)
  private async hoursUpdate() {
    try {
      if (await this.db.setting.findUnique({ where: { key: DONE_KEY_4 } })) return;
      const rows = Object.fromEntries((await this.db.setting.findMany({ where: { key: { in: ["hours", "openingHours"] } } })).map((r) => [r.key, r.value]));
      const set = (key: string, value: string) => this.db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
      const jobs = [];
      if (!rows.hours || /9\s*am\s*to\s*7\s*pm/i.test(rows.hours)) jobs.push(set("hours", (rows.hours || "9am to 7pm, Tuesday to Sunday").replace(/9\s*am\s*to\s*7\s*pm/i, "9am to 5pm")));
      if (!rows.openingHours || rows.openingHours.includes("19:00")) jobs.push(set("openingHours", (rows.openingHours || "Tu-Su 09:00-19:00").replace(/19:00/g, "17:00")));
      jobs.push(this.db.setting.create({ data: { key: DONE_KEY_4, value: new Date().toISOString() } }));
      await this.db.$transaction(jobs);
    } catch (e) {
      this.log.warn(`Could not update the opening hours: ${(e as Error).message}`);
    }
  }

  // Map shows the Google business listing (name and stars), and the centre's map position is filled in
  private async mapUpdate() {
    try {
      if (await this.db.setting.findUnique({ where: { key: DONE_KEY_3 } })) return;
      const rows = Object.fromEntries((await this.db.setting.findMany({ where: { key: { in: ["mapAddress", "geoLat", "geoLng"] } } })).map((r) => [r.key, r.value]));
      const set = (key: string, value: string) => this.db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
      const jobs = [];
      if (!rows.mapAddress || rows.mapAddress.trim() === SHORT_ADDRESS) jobs.push(set("mapAddress", MAP_LISTING));
      if (!rows.geoLat?.trim() && !rows.geoLng?.trim()) jobs.push(set("geoLat", "51.5095585"), set("geoLng", "-0.3498261"));
      jobs.push(this.db.setting.create({ data: { key: DONE_KEY_3, value: new Date().toISOString() } }));
      await this.db.$transaction(jobs);
    } catch (e) {
      this.log.warn(`Could not update the map settings: ${(e as Error).message}`);
    }
  }

  // Address back to the full centre address without "G04"
  private async addressUpdate() {
    try {
      if (await this.db.setting.findUnique({ where: { key: DONE_KEY_2 } })) return;
      const row = await this.db.setting.findUnique({ where: { key: "address" } });
      const current = row?.value.trim() ?? "";
      const jobs = [];
      if (!current || current === SHORT_ADDRESS || /^G04\b/i.test(current)) {
        jobs.push(this.db.setting.upsert({ where: { key: "address" }, update: { value: NEW_ADDRESS }, create: { key: "address", value: NEW_ADDRESS } }));
      }
      jobs.push(this.db.setting.create({ data: { key: DONE_KEY_2, value: new Date().toISOString() } }));
      await this.db.$transaction(jobs);
    } catch (e) {
      this.log.warn(`Could not update the address: ${(e as Error).message}`);
    }
  }

  private async contactUpdate() {
    try {
      if (await this.db.setting.findUnique({ where: { key: DONE_KEY } })) return;
      const rows = Object.fromEntries((await this.db.setting.findMany()).map((r) => [r.key, r.value]));
      const set = (key: string, value: string) => this.db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
      const jobs = [];

      if (rows.address === undefined || rows.address.trim() === OLD_ADDRESS || /^G04\b/i.test(rows.address.trim())) jobs.push(set("address", NEW_ADDRESS));

      const p1 = (rows.phone1 ?? OLD_PHONE).trim();
      const p2 = (rows.phone2 ?? "07417 479393").trim();
      if (p1.replace(/\s/g, "") === OLD_PHONE.replace(/\s/g, "")) {
        jobs.push(set("phone1", p2 || "07417 479393"), set("phone2", ""));
      } else if (p2.replace(/\s/g, "") === OLD_PHONE.replace(/\s/g, "")) {
        jobs.push(set("phone2", ""));
      }

      if (rows.partnerLogos !== undefined && /partner-2\.jpg/.test(rows.partnerLogos)) {
        const kept = rows.partnerLogos.split("\n").filter((l) => !/partner-2\.jpg/.test(l)).join("\n");
        jobs.push(set("partnerLogos", kept));
      }

      jobs.push(this.db.setting.create({ data: { key: DONE_KEY, value: new Date().toISOString() } }));
      await this.db.$transaction(jobs);
      this.log.log("Contact details updated: new address, 020 number removed, GQA logo removed");
    } catch (e) {
      this.log.warn(`Could not update contact details: ${(e as Error).message}`);
    }
  }
}
