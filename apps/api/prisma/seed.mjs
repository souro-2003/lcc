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

// CSCS card types for the Apply CSCS Card page. Based on cscs.uk.com, written in our own words.
const cards = [
  {
    slug: "cscs-green-labourer-card",
    title: "CSCS Green Card - Labourer",
    cardGroup: "Labouring roles",
    colour: "#00a651",
    bandLabel: "LABOURER",
    validity: "2 years on first application, 5 years on renewal",
    summary: "For general labourers and site operatives.",
    body: "## Who it is for\n\nPeople working in labouring roles on site. It is not for people training for or working in a skilled trade.\n\n## What you need\n\n- A Level 1 Award in Health and Safety in a Construction Environment, or a recognised alternative\n- A pass in the CITB Health, Safety and Environment test within the last two years\n\n## Good to know\n\nThe card can be renewed only if you are still working as a labourer and can show proof of that work.",
    requirements: "CITB HS&E Test | /book/citb-hse-test\nOne day Health and Safety Awareness course | /book/cscs-green-card-course",
    sortOrder: 1,
  },
  {
    slug: "cscs-apprentice-card",
    title: "CSCS Apprentice Card",
    cardGroup: "Entering the industry",
    colour: "#e4002b",
    bandLabel: "APPRENTICE",
    validity: "4 years and 6 months",
    summary: "For people on a recognised apprenticeship.",
    body: "## Who it is for\n\nPeople who have started, or are about to start, a recognised apprenticeship.\n\n## What you need\n\n- Proof that you are registered on a recognised apprenticeship\n\n## Good to know\n\nCSCS issues Apprentice cards free of charge.",
    requirements: "CITB HS&E Test | /book/citb-hse-test",
    sortOrder: 2,
  },
  {
    slug: "cscs-trainee-card",
    title: "CSCS Trainee Card",
    cardGroup: "Entering the industry",
    colour: "#e4002b",
    bandLabel: "TRAINEE",
    validity: "5 years",
    summary: "For people registered for a construction qualification.",
    body: "## Who it is for\n\nWorkers who are registered for a competence assessed qualification such as an NVQ or SVQ, or who have achieved a construction qualification that is not competence assessed.\n\n## What you need\n\n- Proof of registration for the qualification, or the certificate\n- A pass in the CITB Health, Safety and Environment test within the last two years\n\n## Good to know\n\nThis card gives you time to finish your qualification and move to a skilled card.",
    requirements: "CITB HS&E Test | /book/citb-hse-test",
    sortOrder: 3,
  },
  {
    slug: "cscs-industry-placement-card",
    title: "CSCS Industry Placement Card",
    cardGroup: "Entering the industry",
    colour: "#e4002b",
    bandLabel: "INDUSTRY PLACEMENT",
    validity: "Set by CSCS, check before applying",
    summary: "For students who need a site work placement.",
    body: "## Who it is for\n\nPeople on a construction related qualification or training programme that includes a work placement of at least three weeks.\n\n## What you need\n\n- Proof from your college or training provider that the placement is part of your course\n- A pass in the CITB Health, Safety and Environment test within the last two years\n\n## Good to know\n\nAsk us if you are not sure whether your course qualifies.",
    requirements: "CITB HS&E Test | /book/citb-hse-test",
    sortOrder: 4,
  },
  {
    slug: "cscs-provisional-card",
    title: "CSCS Provisional Card",
    cardGroup: "Entering the industry",
    colour: "#e4002b",
    bandLabel: "PROVISIONAL",
    validity: "6 months",
    summary: "A temporary card for people in a probationary period.",
    body: "## Who it is for\n\nPeople working through a probationary period while the employer decides whether they are suitable for the job.\n\n## What you need\n\n- A pass in the CITB Health, Safety and Environment test within the last two years\n\n## Good to know\n\nThis is a temporary card. Plan your next card before it runs out.",
    requirements: "CITB HS&E Test | /book/citb-hse-test",
    sortOrder: 5,
  },
  {
    slug: "cscs-experienced-worker-card",
    title: "CSCS Experienced Worker Card",
    cardGroup: "Skilled workers",
    colour: "#e4002b",
    bandLabel: "EXPERIENCED WORKER",
    validity: "1 year",
    summary: "For workers with site experience who are registered for a qualification.",
    body: "## Who it is for\n\nWorkers with on the job experience, normally at least one year in the last three, who are registered to complete a construction related NVQ or SVQ.\n\n## What you need\n\n- Proof that you are registered for the qualification\n- A pass in the CITB Health, Safety and Environment test within the last two years\n\n## Good to know\n\nThis is a temporary card that covers you while you complete the qualification.",
    requirements: "CITB HS&E Test | /book/citb-hse-test",
    sortOrder: 6,
  },
  {
    slug: "cscs-blue-skilled-worker-card",
    title: "CSCS Blue Card - Skilled Worker",
    cardGroup: "Skilled workers",
    colour: "#0072bc",
    bandLabel: "SKILLED WORKER",
    validity: "5 years",
    summary: "For skilled workers who hold a construction related NVQ or SVQ.",
    body: "## Who it is for\n\nSkilled workers who have achieved a construction related NVQ or SVQ, normally at level 2.\n\n## What you need\n\n- Your NVQ or SVQ certificate\n- A pass in the CITB Health, Safety and Environment test within the last two years\n\n## Good to know\n\nWe can help you with the NVQ if you do not hold one yet.",
    requirements: "CITB HS&E Test | /book/citb-hse-test",
    sortOrder: 7,
  },
  {
    slug: "cscs-gold-skilled-worker-card",
    title: "CSCS Gold Card - Skilled Worker",
    cardGroup: "Skilled workers",
    colour: "#c39b5f",
    bandLabel: "ADVANCED CRAFT",
    validity: "5 years",
    summary: "For people with a higher level construction qualification.",
    body: "## Who it is for\n\nPeople who have achieved a construction related NVQ or SVQ at level 3.\n\n## What you need\n\n- Your level 3 NVQ or SVQ certificate\n- A pass in the CITB Health, Safety and Environment test within the last two years\n\n## Good to know\n\nPreviously known as the Gold Advanced Craft card.",
    requirements: "CITB HS&E Test | /book/citb-hse-test",
    sortOrder: 8,
  },
  {
    slug: "cscs-experienced-technical-supervisor-manager-card",
    title: "Experienced Technical, Supervisor or Manager Card",
    cardGroup: "Supervisors and managers",
    colour: "#e4002b",
    bandLabel: "EXPERIENCED TECHNICAL, SUPERVISOR OR MANAGER",
    validity: "Set by CSCS, check before applying",
    summary: "For supervisors and managers with experience who are registered for a qualification.",
    body: "## Who it is for\n\nSupervisors, managers and technical workers with on the job experience who are registered to complete their qualification.\n\n## What you need\n\n- Proof that you are registered for the supervisory or management qualification\n- A pass in the CITB Health, Safety and Environment test at the level for your role\n\n## Good to know\n\nThis is a temporary card that covers you while you complete the qualification.",
    requirements: "CITB HS&E Test | /book/citb-hse-test",
    sortOrder: 9,
  },
  {
    slug: "cscs-gold-supervisor-card",
    title: "CSCS Gold Card - Technical or Supervisory",
    cardGroup: "Supervisors and managers",
    colour: "#c39b5f",
    bandLabel: "SUPERVISOR",
    validity: "5 years",
    summary: "For site supervisors and people in supervisory or technical roles.",
    body: "## Who it is for\n\nSite supervisors and people working in supervisory or technical occupations.\n\n## What you need\n\n- A construction related Supervisory or Technical NVQ or SVQ at the right level\n- A pass in the CITB Specialist Supervisory Health, Safety and Environment test\n\n## Good to know\n\nPreviously known as the Gold Supervisor card.",
    requirements: "CITB HS&E Test | /book/citb-hse-test",
    sortOrder: 10,
  },
  {
    slug: "cscs-black-manager-card",
    title: "CSCS Black Card - Technical or Managerial",
    cardGroup: "Supervisors and managers",
    colour: "#111111",
    bandLabel: "MANAGER",
    validity: "5 years",
    summary: "For managers and technical roles in site management.",
    body: "## Who it is for\n\nManagers and people in technical occupations in site management.\n\n## What you need\n\n- A Construction Management or Technical NVQ or SVQ at the right level\n- A pass in the CITB Managers and Professionals Health, Safety and Environment test\n\n## Good to know\n\nPreviously known as the Black Manager card.",
    requirements: "CITB HS&E Test | /book/citb-hse-test",
    sortOrder: 11,
  },
  {
    slug: "cscs-white-academically-qualified-person-card",
    title: "CSCS White Card - Academically Qualified Person",
    cardGroup: "Academically and professionally qualified",
    colour: "#cfcfcf",
    bandLabel: "ACADEMICALLY QUALIFIED PERSON",
    validity: "5 years",
    summary: "For people with certain construction related degrees, HNDs, HNCs or CIOB Certificates.",
    body: "## Who it is for\n\nPeople who have completed certain construction related degrees, HNDs, HNCs or CIOB Certificates. Some NEBOSH diplomas and certificates are accepted too.\n\n## What you need\n\n- Your qualification certificate\n- A pass in the CITB Managers and Professionals Health, Safety and Environment test, or the CIC Health and Safety Test\n\n## Good to know\n\nAsk us to check whether your qualification is on the accepted list.",
    requirements: "CITB HS&E Test | /book/citb-hse-test",
    sortOrder: 12,
  },
  {
    slug: "cscs-white-professionally-qualified-person-card",
    title: "CSCS White Card - Professionally Qualified Person",
    cardGroup: "Academically and professionally qualified",
    colour: "#cfcfcf",
    bandLabel: "PROFESSIONALLY QUALIFIED PERSON",
    validity: "5 years",
    summary: "For members of professional bodies approved by CSCS.",
    body: "## Who it is for\n\nMembers of professional bodies approved by CSCS.\n\n## What you need\n\n- Proof of membership at the correct grade\n- A pass in the CITB Managers and Professionals Health, Safety and Environment test, or the CIC Health and Safety Test\n\n## Good to know\n\nYour membership must be current when you apply.",
    requirements: "CITB HS&E Test | /book/citb-hse-test",
    sortOrder: 13,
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
// Photos for the starter courses, only where the admin has not set one
const coursePhotos = {
  "cscs-green-card-course": "/images/course-cscs.jpg",
  "smsts-online": "/images/course-smsts.png",
  "sssts-online": "/images/course-sssts.jpg",
  "emergency-first-aid-at-work": "/images/course-first-aid.jpg",
};
for (const [slug, imageUrl] of Object.entries(coursePhotos)) {
  await db.course.updateMany({ where: { slug, imageUrl: "" }, data: { imageUrl } });
}

for (const c of cards) {
  await db.cscsCard.upsert({ where: { slug: c.slug }, update: {}, create: c });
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

// The first home banner slide is made from the current banner settings, only when there are no slides yet
if ((await db.heroSlide.count()) === 0) {
  const saved = Object.fromEntries((await db.setting.findMany()).map((r) => [r.key, r.value]));
  const firstButton = (saved.heroButtons ?? "Book CSCS Green Card | /book/cscs-green-card-course").split("\n")[0].split("|").map((p) => p.trim());
  await db.heroSlide.create({
    data: {
      kicker: saved.heroKicker || "Green Card - Blue Card - Gold Card",
      title: saved.heroTitle || "Get Your CSCS - CPCS Card",
      text: saved.heroSubtitle || "Book your course in two minutes. No account needed. Pay in full or secure your place with a deposit.",
      buttonText: firstButton[0] || "Book CSCS Green Card",
      buttonLink: firstButton[1] || "/book/cscs-green-card-course",
      image: saved.heroImage || "/images/hero.jpg",
      showQuickButtons: true,
      sortOrder: 0,
    },
  });
}

console.log("Starter courses, CSCS cards, pages and the WELCOME10 coupon are ready.");
await db.$disconnect();
