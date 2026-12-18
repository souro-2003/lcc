import type { PageLink, Promo } from "./types";
import { cached } from "./api";

export const DEFAULT_SETTINGS = {
  siteName: "Learning Connect Construction",
  heroKicker: "Green Card - Blue Card - Gold Card",
  heroTitle: "Get Your CSCS - CPCS Card",
  heroSubtitle:
    "Book your course in two minutes. No account needed. Pay in full or secure your place with a deposit.",
  heroButtons:
    "Book CSCS Green Card | /book/cscs-green-card-course\nApply for CSCS Card | /cscs-cards\nBook CITB HSE Test | /book/citb-hse-test\nSSSTS | /book/sssts-online\nSMSTS | /book/smsts-online",
  heroImage: "/images/hero.jpg",
  homeTiles:
    "CITB Courses | /courses?category=CITB | /images/tile-citb.jpg\nCSCS Cards | /cscs-cards | /images/tile-cscs.jpg\nFirst Aid | /courses?category=FIRST_AID | /images/tile-first-aid.jpg",
  partnerLogos: "/images/partner-1.jpg\n/images/partner-2.jpg\n/images/partner-3.jpg",
  navLinks:
    "Home | /\nCITB Courses | /courses?category=CITB\nNVQ | /courses?category=NVQ\nFirst Aid | /courses?category=FIRST_AID\nApply CSCS Card | /cscs-cards",
  cardsIntro:
    "Here are the CSCS cards you can apply for. You need the right qualification, or proof you are registered for it, for the card you choose. Most cards also need a pass in the CITB Health, Safety and Environment test within the last two years. Open Know more on any card to see what applies.",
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
  heroButtons: "Home banner: buttons, one per line as Button text | link (the first one is the main blue button)",
  heroImage: "Home banner: photo link",
  homeTiles: "Home page photo tiles, one per line as Title | link | photo link",
  partnerLogos: "Home page partner logos, one photo link per line",
  navLinks: "Top menu: one per line as Menu text | link",
  cardsIntro: "Apply CSCS Card page: introduction text",
  phone1: "Phone number 1",
  phone2: "Phone number 2",
  email: "Contact email",
  hours: "Opening hours",
  address: "Address",
  companyLine: "Footer company line",
  announcement: "Announcement bar (leave empty to hide)",
};

// Turns "Text | /link" lines from the settings into links. Only site paths and web addresses are allowed.
export function parseLinks(text: string) {
  return (text ?? "")
    .split("\n")
    .map((line) => {
      const [label, href] = line.split("|").map((part) => part.trim());
      return { label, href };
    })
    .filter((l) => l.label && l.href && (l.href.startsWith("/") || /^https?:\/\//.test(l.href)));
}

// Turns "Title | /link | /photo" lines into photo tiles for the home page.
export function parseTiles(text: string) {
  return (text ?? "")
    .split("\n")
    .map((line) => {
      const [label, href, image] = line.split("|").map((part) => part.trim());
      return { label, href, image };
    })
    .filter((t) => t.label && t.href && t.image && (t.href.startsWith("/") || /^https?:\/\//.test(t.href)));
}

// Settings and policy page links. Cached, and refreshed the moment the admin saves a change.
export async function getSite() {
  const site = await cached<{ settings: Partial<Settings>; pages: PageLink[]; promo?: Promo }>("/public/site", {
    settings: {},
    pages: [],
  });
  return { settings: { ...DEFAULT_SETTINGS, ...site.settings }, pages: site.pages ?? [], promo: site.promo ?? null };
}
