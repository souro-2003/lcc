import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { PrismaService } from "./prisma.service";

// One-time update of saved contact details (December 2026): new address format, the 020 number removed,
// and the GQA logo taken off the home page. It runs once; later changes made in admin are kept.
const DONE_KEY = "_update_contact_2026_12";
const OLD_ADDRESS = "G04, Unit 3, Pure Life, 399 Uxbridge Road, Southall, Middlesex, UB1 3EJ";
const NEW_ADDRESS = "399 Uxbridge Rd, London UB1 3EJ, United Kingdom";
const OLD_PHONE = "020 3745 5558";

@Injectable()
export class SettingsUpdate implements OnApplicationBootstrap {
  private readonly log = new Logger("Settings");
  constructor(private readonly db: PrismaService) {}

  async onApplicationBootstrap() {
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
