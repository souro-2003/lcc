// Small helpers shared by the API. Amounts are whole numbers internally and shown in pounds.

export type PayOption = "FULL" | "PARTIAL";
export type CourseLike = { pricePence: number; allowPartial: boolean; depositPence: number };
export type CouponLike = { type: "PERCENT" | "FIXED"; value: number } | null;

export function quote(course: CourseLike, coupon: CouponLike, payOption: PayOption) {
  const subtotal = course.pricePence;
  let discount = 0;
  if (coupon) {
    discount = coupon.type === "PERCENT" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  }
  discount = Math.max(0, Math.min(discount, subtotal));
  const total = subtotal - discount;
  const canPartial = course.allowPartial && course.depositPence > 0 && course.depositPence < total;
  const partial = payOption === "PARTIAL" && canPartial;
  const dueNow = partial ? course.depositPence : total;
  return { subtotal, discount, total, canPartial, partial, dueNow, balanceLater: total - dueNow };
}

export function toPence(value: unknown) {
  const n = parseFloat(String(value ?? "").replace(/[£,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
}

export const clean = (v: unknown, max = 120) => String(v ?? "").trim().slice(0, max);

export const isOn = (v: unknown) => v === true || v === "on" || v === "true";

export const toInt = (v: unknown) => Math.max(0, parseInt(String(v ?? ""), 10) || 0);

export const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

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
