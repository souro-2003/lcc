import type { PageLink } from "./types";
import { cached } from "./api";

export const DEFAULT_SETTINGS = {
  siteName: "Learning Connect Construction",
  heroKicker: "Green Card, Blue Card, Gold Card",
  heroTitle: "Book CSCS Green Card",
  heroSubtitle:
    "Book your course in two minutes. No account needed. Pay in full or secure your place with a deposit.",
  heroButton: "Book CSCS Green Card",
  heroCourseSlug: "cscs-green-card-course",
  phone1: "020 3745 5558",
  phone2: "07417 479393",
  email: "",
  hours: "9am to 7pm, Tuesday to Sunday",
  address: "G04, Unit 3, Pure Life, 399 Uxbridge Road, Southall, Middlesex, UB1 3EJ",
  companyLine: "Learning Connect Construction is a part of Oxford Care Services. Registration Number 09258406",
  announcement: "",
};

export type Settings = typeof DEFAULT_SETTINGS;

export const SETTING_LABELS: Record<keyof Settings, string> = {
  siteName: "Site name",
  heroKicker: "Home banner: small line above the title",
  heroTitle: "Home banner: main title",
  heroSubtitle: "Home banner: text under the title",
  heroButton: "Home banner: button text",
  heroCourseSlug: "Home banner: course the button books",
  phone1: "Phone number 1",
  phone2: "Phone number 2",
  email: "Contact email",
  hours: "Opening hours",
  address: "Address",
  companyLine: "Footer company line",
  announcement: "Announcement bar (leave empty to hide)",
};

// Settings and policy page links. Cached, and refreshed the moment the admin saves a change.
export function getSite() {
  return cached<{ settings: Settings; pages: PageLink[] }>("/public/site", {
    settings: DEFAULT_SETTINGS,
    pages: [],
  });
}
