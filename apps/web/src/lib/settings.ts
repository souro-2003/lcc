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
    "CITB Courses | /citb-courses | /images/tile-citb.jpg\nCSCS Cards | /cscs-cards | /images/tile-cscs.jpg\nFirst Aid | /first-aid | /images/tile-first-aid.jpg",
  partnerLogos: "/images/partner-1.jpg\n/images/partner-3.jpg",
  cardsIntro:
    "Here are the CSCS cards you can apply for. You need the right qualification, or proof you are registered for it, for the card you choose. Most cards also need a pass in the CITB Health, Safety and Environment test within the last two years. Open Know more on any card to see what applies.",
  whatsapp: "447417479393",
  seoDescription:
    "Book CSCS cards, CITB SMSTS and SSSTS, the CITB HS&E test and first aid courses in London. Classroom in Southall or live online. No account needed, pay in full or by deposit.",
  whyPoints:
    "CITB approved centre | Site safety training delivered to CITB standards.\nNo account needed | One short form, then pay securely online.\nPay your way | Pay in full, or secure your place with a deposit where offered.\nLearn how it suits you | Classroom in Southall, live online or self paced.",
  faqs:
    "Do I need to create an account to book? | No. Enter your name, email and mobile, then pay. That is all.\nCan I pay a deposit? | Yes, on any course that shows a deposit price. Pay the deposit today and the rest later from the link we send you.\nWhere are classroom courses held? | At our training centre in Southall, West London. The full address is at the bottom of every page.\nCan I do the course online? | Many courses run live on Zoom, so you can join from anywhere in the UK. Look for Online on the course card.\nHow do I get my CSCS card? | Most cards need the right qualification and a pass in the CITB Health, Safety and Environment test within the last two years. Use the card finder on our Apply CSCS Card page to see what you need.\nWhat should I bring on the day? | Bring valid photo ID. Each course page lists anything else you need.\nI started a booking but did not finish. What now? | Your details are saved. Call or WhatsApp us and we will send you a link to finish where you left off.",
  homeSteps:
    "Choose a course | Pick classroom, online or self paced.\nTell us who you are | Name, email and mobile. No account or password.\nPay securely | Pay in full, or pay a deposit where it is offered.",
  bookingPoints: "Secure card payment\nBooking reference straight away\nNo account or password",
  cardsBlurb:
    "Tell us what you do and we will point you to the right card. Then book the test or course you need and apply, all in one place.",
  citbIntro:
    "CITB Site Safety Plus courses for site supervisors and managers, including SMSTS and SSSTS, plus the CITB Health, Safety and Environment test. Learn live online or in our Southall classroom.",
  nvqIntro:
    "Work based NVQs assessed on site, so you can prove your skills and move up to the Blue, Gold or Black CSCS card.",
  firstAidIntro: "Practical first aid at work courses at our Southall training centre, for site teams and employers.",
  aboutText:
    "Learning Connect Construction is a construction training centre in Southall, West London, and part of Oxford Care Services. We help people get onto site and move up: CSCS cards, CITB site safety courses, the CITB HS&E test, NVQs and first aid.\n\nBook online in two minutes with no account, pay in full or by deposit, and learn in our classroom, live online or at your own pace.",
  phone1: "07417 479393",
  phone2: "",
  email: "",
  hours: "9am to 5pm, Tuesday to Sunday",
  address: "Unit 3, Pure Life, 399 Uxbridge Road, Southall, Middlesex, UB1 3EJ",
  mapAddress: "Learning Connect Construction, 399 Uxbridge Rd, London UB1 3EJ",
  googleRating: "4.9",
  googleReviews: "1425",
  googleReviewsUrl: "https://www.google.com/maps/search/?api=1&query=Learning+Connect+Construction+399+Uxbridge+Rd+London+UB1+3EJ",
  companyLine: "Learning Connect Construction is a part of Oxford Care Services. Registration Number 09258406",
  announcement: "",
  sspCourses: "SSSTS - 2 days\nSSSTS Refresher - 1 day\nSMSTS - 5 days\nSMSTS Refresher - 2 days",
  openingHours: "Tu-Su 09:00-17:00",
  redirects: "",
  googlePlaceId: "",
  mapsUrl: "",
  socialLinks: "",
  geoLat: "51.5096887",
  geoLng: "-0.3490803",
  googleVerification: "",
  bingVerification: "",
};

export type Settings = typeof DEFAULT_SETTINGS;

export const SETTING_LABELS: Record<keyof Settings, string> = {
  siteName: "Site name",
  heroKicker: "Home banner: small line above the title",
  heroTitle: "Home banner: main title",
  heroSubtitle: "Home banner: text under the title",
  heroButtons: "Home banner: quick buttons, one per line as Button text | link (shown on slides that have quick buttons switched on)",
  heroImage: "Home banner: photo link",
  homeTiles: "Home page photo tiles, one per line as Title | link | photo link | short text (optional)",
  partnerLogos: "Home page partner logos, one photo link per line",
  cardsIntro: "Apply CSCS Card page: introduction text",
  whatsapp: "WhatsApp number in international form without + (for example 447417479393)",
  seoDescription: "Google description for the home page",
  whyPoints: "Home page trust points, one per line as Title | text",
  faqs: "Home page questions, one per line as Question | Answer",
  homeSteps: "Home page booking steps, one per line as Title | text",
  bookingPoints: "Reassurance points under every booking form, one per line",
  cardsBlurb: "Home page CSCS card section text",
  citbIntro: "CITB Courses page: introduction text",
  nvqIntro: "NVQ page: introduction text",
  firstAidIntro: "First Aid page: introduction text",
  aboutText: "About us page text",
  phone1: "Phone number 1",
  phone2: "Phone number 2",
  email: "Contact email",
  hours: "Opening hours",
  address: "Address",
  mapAddress: "Map location: what Google Maps searches for. Start with the business name so the map shows your listing and stars",
  googleRating: "Google rating shown on the site (e.g. 4.9). Leave empty to hide the rating",
  googleReviews: "Number of Google reviews (e.g. 1425)",
  googleReviewsUrl: "Link to your Google reviews or Google Maps listing",
  companyLine: "Footer company line",
  sspCourses: "SSP Registration form: course choices, one per line (e.g. SMSTS - 5 days)",
  openingHours: "Opening hours for Google, one per line as day range and times, e.g. Tu-Su 09:00-17:00 (Mo Tu We Th Fr Sa Su)",
  googlePlaceId: "Google listing ID (filled in by itself when the Google key is set; starts with ChIJ). The map and the stars use this one listing",
  redirects: "Old web addresses: one per line as old address | new address (e.g. /cscs-green-card.php | /book/cscs-green-card-course). Visitors and Google are sent to the new page for good",
  mapsUrl: "Google Business Profile or Google Maps link for your centre",
  socialLinks: "Your pages on other sites (Facebook, Instagram, LinkedIn, Yell, CITB directory), one link per line",
  geoLat: "Centre location for Google: latitude (from Google Maps, e.g. 51.5097)",
  geoLng: "Centre location for Google: longitude (e.g. -0.3792)",
  googleVerification: "Google Search Console verification code (the content part of the meta tag)",
  bingVerification: "Bing Webmaster verification code",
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
      const [label, href, image, text] = line.split("|").map((part) => part.trim());
      return { label, href, image, text: text ?? "" };
    })
    .filter((t) => t.label && t.href && t.image && (t.href.startsWith("/") || /^https?:\/\//.test(t.href)));
}

// Turns "Title | text" lines into pairs (used for trust points and questions).
export function parsePairs(text: string) {
  return (text ?? "")
    .split("\n")
    .map((line) => {
      const [title, ...rest] = line.split("|");
      return { title: title.trim(), text: rest.join("|").trim() };
    })
    .filter((p) => p.title && p.text);
}

export const SITE_URL = (process.env.SITE_URL ?? "https://learningconnectconstruction.co.uk").replace(/\/$/, "");

// Settings and policy page links. Cached, and refreshed the moment the admin saves a change.
export async function getSite() {
  const site = await cached<{ settings: Partial<Settings>; pages: PageLink[]; promo?: Promo }>("/public/site", {
    settings: {},
    pages: [],
  });
  return { settings: { ...DEFAULT_SETTINGS, ...site.settings }, pages: site.pages ?? [], promo: site.promo ?? null };
}
