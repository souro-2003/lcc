// Starter content so the site is not empty. Safe to run more than once.
// Everything here can be changed later from the admin panel.
import { readFileSync, existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

if (!process.env.DATABASE_URL && existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*"?(.*?)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const db = new PrismaClient();

const courses = [
  {
    slug: "cscs-green-card-course",
    category: "CSCS",
    title: "CSCS Green Card Course (Health and Safety Awareness)",
    type: "CLASSROOM",
    summary: "The one day course that meets the training requirement for the green CSCS Labourer card.",
    description:
      "This one day classroom course covers the health and safety awareness training needed for the green CSCS Labourer card.\n\n## What you get\n\n- One day of tutor led training\n- Help with the next steps towards your card\n\nSample text. Edit this course in the admin panel.",
    pricePence: 13000,
    allowPartial: true,
    depositPence: 5000,
    duration: "1 day",
    location: "Southall",
    dates: "",
    details: "Awarding body | Sample, edit in admin\nCertificate | Issued after you pass\nWhat to bring | Photo ID\nEntry requirements | None",
    sortOrder: 1,
  },
  {
    slug: "smsts-online",
    category: "CITB",
    title: "SMSTS Online",
    type: "ONLINE",
    summary: "CITB Site Management Safety Training Scheme, five live days on Zoom.",
    description: "Five live tutor led days on Zoom, open to candidates across the UK.\n\nSample text. Edit this course in the admin panel.",
    pricePence: 45000,
    allowPartial: true,
    depositPence: 10000,
    duration: "5 days",
    location: "Live on Zoom",
    dates: "6, 7, 13, 14 and 20 February 2027",
    sortOrder: 2,
  },
  {
    slug: "sssts-online",
    category: "CITB",
    title: "SSSTS Online",
    type: "ONLINE",
    summary: "CITB Site Supervision Safety Training Scheme, two live days on Zoom.",
    description: "Two live tutor led days on Zoom, open to candidates across the UK.\n\nSample text. Edit this course in the admin panel.",
    pricePence: 25000,
    allowPartial: false,
    depositPence: 0,
    duration: "2 days",
    location: "Live on Zoom",
    dates: "",
    sortOrder: 3,
  },
  {
    slug: "emergency-first-aid-at-work",
    category: "FIRST_AID",
    title: "Emergency First Aid at Work",
    type: "CLASSROOM",
    summary: "One day first aid course at our Southall centre.",
    description: "Sample text. Edit this course in the admin panel.",
    pricePence: 9000,
    allowPartial: false,
    depositPence: 0,
    duration: "1 day",
    location: "Southall",
    dates: "",
    sortOrder: 4,
  },
  {
    slug: "hse-test-revision",
    category: "CITB",
    title: "CITB HS&E Test Revision",
    type: "SELF_PACED",
    summary: "Revise for the CITB Health, Safety and Environment test in your own time.",
    description: "Study online whenever it suits you.\n\nSample text. Edit this course in the admin panel.",
    pricePence: 5000,
    allowPartial: false,
    depositPence: 0,
    duration: "Study at your own pace",
    location: "Online",
    dates: "",
    sortOrder: 5,
  },
  {
    slug: "citb-hse-test",
    category: "CITB",
    title: "CITB Health, Safety and Environment Test",
    type: "CLASSROOM",
    summary: "Book the CITB HS&E touch screen test needed for your CSCS card.",
    description: "We book your CITB Health, Safety and Environment test for you.\n\nSample text. Edit this course in the admin panel.",
    pricePence: 5000,
    allowPartial: false,
    depositPence: 0,
    duration: "45 minutes",
    location: "Test centre near you",
    dates: "",
    sortOrder: 6,
  },
  {
    slug: "apply-for-cscs-card",
    category: "CSCS",
    title: "Apply for CSCS Card",
    type: "ONLINE",
    summary: "We handle your CSCS card application for you.",
    description: "Tell us who you are and our team will complete your CSCS card application with you.\n\nSample text and price. Edit this in the admin panel.",
    pricePence: 6000,
    allowPartial: false,
    depositPence: 0,
    duration: "",
    location: "Online",
    dates: "",
    sortOrder: 7,
  },
  {
    slug: "nvq-level-2-construction",
    category: "NVQ",
    title: "NVQ Level 2 in Construction",
    type: "SELF_PACED",
    summary: "Work based NVQ assessed on site, leading to the Blue CSCS card.",
    description: "Sample text and price. Edit this course in the admin panel.",
    pricePence: 80000,
    allowPartial: true,
    depositPence: 20000,
    duration: "8 to 12 weeks",
    location: "Assessed at your workplace",
    dates: "",
    sortOrder: 8,
  },
];

const pages = [
  {
    slug: "terms-and-conditions",
    title: "Terms and Conditions",
    body: "Sample text only. Replace this with your real terms in Admin, Terms and policies.\n\n## Bookings\n\nA place on a course is confirmed once payment or a deposit has been received.\n\n## Identification\n\nCandidates must bring valid photo identification on the day of the course.",
  },
  {
    slug: "refund-policy",
    title: "Refund Policy",
    body: "Sample text only. Replace this with your real refund policy in Admin, Terms and policies.\n\n## Cancellations\n\nExplain here how and when a candidate can cancel or move a booking, and what is refunded.",
  },
  {
    slug: "privacy-policy",
    title: "Privacy Policy",
    body: "Sample text only. Replace this with your real privacy policy in Admin, Terms and policies.\n\n## Booking details\n\nWhen you start a booking we save your name, email address and mobile number so that our team can help you if the booking is not finished.",
    showAtBooking: false,
  },
];

for (const c of courses) {
  await db.course.upsert({ where: { slug: c.slug }, update: { category: c.category }, create: c });
}
for (const p of pages) {
  await db.contentPage.upsert({ where: { slug: p.slug }, update: {}, create: p });
}
await db.coupon.upsert({
  where: { code: "WELCOME10" },
  update: {},
  create: { code: "WELCOME10", type: "PERCENT", value: 10 },
});

// Show the welcome coupon in the top bar of the website if no coupon is shown there yet
if ((await db.coupon.count({ where: { showInHeader: true } })) === 0) {
  await db.coupon.updateMany({ where: { code: "WELCOME10" }, data: { showInHeader: true } });
}

console.log("Starter courses, pages and the WELCOME10 coupon are ready.");
await db.$disconnect();
