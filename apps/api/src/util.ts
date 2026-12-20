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

// End of the given day (YYYY-MM-DD) in UK time, whatever time zone the server runs in.
export function ukEndOfDay(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const noon = new Date(Date.UTC(y, m - 1, d, 12));
  const name = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", timeZoneName: "shortOffset" })
    .formatToParts(noon)
    .find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const offset = Number((/GMT([+-]\d+)/.exec(name) ?? [])[1] ?? 0);
  return new Date(Date.UTC(y, m - 1, d, 23, 59, 59) - offset * 3600 * 1000);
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
