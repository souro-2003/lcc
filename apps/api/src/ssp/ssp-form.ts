// The SSP course pre-registration form: questions, options and checks.
// The same wording is in apps/web/src/lib/ssp.ts for the website form. The English answer key is not here:
// it is staff only and lives with the admin pages.

export const SCHEMA_VERSION = "ssp-2026-12";

export const COURSES = ["SSSTS - 2 days", "SSSTS Refresher - 1 day", "SMSTS - 5 days", "SMSTS Refresher - 2 days"];
export const isRefresher = (course: string) => /Refresher/.test(course);
// Which existing certificate a refresher needs, if any
export const certKindFor = (course: string) =>
  course === "SSSTS Refresher - 1 day" ? "SSSTS_CERT" : course === "SMSTS Refresher - 2 days" ? "SMSTS_CERT" : "";

export const DELIVERY = ["CLASSROOM", "REMOTE"];
export const PUBLICATION = ["ELECTRONIC", "PHYSICAL"];
export const COUNTRIES = ["United Kingdom", "Ireland", "Other"];
export const ID_TYPES = ["PASSPORT", "UK_DRIVING_LICENCE", "OTHER_PHOTO_ID"];
export const YES_NO = ["YES", "NO"];
export const YES_NO_NA = ["YES", "NO", "NA"];
export const GB_LOCATION = ["YES", "NO", "NA_CLASSROOM"];

export const READINESS = [
  "Are you able to use a laptop or desktop computer for remote learning?",
  "Do you have a webcam available for remote learning?",
  "Do you have a microphone available for remote learning?",
  "Do you have reliable internet access for remote learning?",
  "Do you have a quiet room suitable for remote learning?",
  "Can you use a video meeting platform for remote learning sessions?",
];

// Answers are saved as the option text the candidate chose, exactly as shown
export const ENGLISH = [
  { q: "Notice: Visitors must report to reception before entering the site. Where must visitors report?", options: ["Reception", "Car park", "Stores"] },
  {
    q: "Message: Your appointment was 11 November 1:30pm and is now 12 November 10:30am. What is the new date/time?",
    options: ["12 November 10:30am", "12 November 1:30pm", "13 November 10:30am"],
  },
  { q: "The site ___ closed yesterday:", options: ["is", "was", "will be"] },
  { q: "Correct spelling:", options: ["necessary", "neccessary", "necesary"] },
  { q: "If you see an unsafe condition on site, what one action would you take?", options: [] as string[] },
];

export const DECLARATION_VERSION = "2026-12-v1";
export const DECLARATION_TEXT =
  "I confirm that the information I have provided is accurate and complete to the best of my knowledge, and I am happy to proceed with this registration. I understand that my registration information and uploaded documents, including photographic ID and certificates where applicable, will be held and used by Learning Connect and shared with CITB as required for course administration, identity verification, assessment, certification and relevant course records. I agree to attend and participate in the full course, show my original photographic ID and notify Learning Connect of any changes.";

// Upload rules
export const UPLOADS = {
  ID: { max: 2048 * 1024, label: "ID" },
  SSSTS_CERT: { max: 10 * 1024 * 1024, label: "Existing SSSTS certificate" },
  SMSTS_CERT: { max: 10 * 1024 * 1024, label: "Existing SMSTS certificate" },
} as const;
export type UploadKind = keyof typeof UPLOADS;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

const txt = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);
const one = (v: unknown, list: string[]) => (list.includes(String(v ?? "")) ? String(v) : "");

export type SspInput = ReturnType<typeof readForm>;

// Reads the form as sent. Answers that do not apply to the choices made are dropped, so a hidden question
// never keeps an old answer.
export function readForm(b: Record<string, unknown>) {
  const a = (b.answers && typeof b.answers === "object" ? b.answers : {}) as Record<string, unknown>;
  const courseTitle = one(b.courseTitle, COURSES);
  const refresher = isRefresher(courseTitle);
  const gbLocation = one(a.gbLocation, GB_LOCATION);
  const adjustments = one(a.adjustments, YES_NO);
  const sent = Array.isArray(a.english) ? a.english : [];
  // Saved exactly as chosen or typed, spelling included
  const english = ENGLISH.map((e, i) => (e.options.length ? one(sent[i], e.options) : String(sent[i] ?? "").slice(0, 2000)));

  const top = {
    courseTitle,
    deliveryMethod: one(String(b.deliveryMethod ?? "").toUpperCase(), DELIVERY),
    firstName: txt(b.firstName, 80),
    middleName: txt(b.middleName, 80),
    lastName: txt(b.lastName, 80),
    dateOfBirth: txt(b.dateOfBirth, 10),
    email: txt(b.email, 200).toLowerCase(),
    phone: txt(b.phone, 40),
    address1: txt(b.address1, 200),
    address2: txt(b.address2, 200),
    city: txt(b.city, 100),
    county: txt(b.county, 100),
    postcode: txt(b.postcode, 12).toUpperCase(),
    country: one(b.country, COUNTRIES),
    publication: one(String(b.publication ?? "ELECTRONIC").toUpperCase(), PUBLICATION),
  };
  const answers = {
    niNumber: txt(a.niNumber, 20).toUpperCase(),
    cscsNumber: txt(a.cscsNumber, 40),
    idType: one(a.idType, ID_TYPES),
    jobTitle: txt(a.jobTitle, 120),
    supervisoryExperience: one(a.supervisoryExperience, YES_NO),
    yearsExperience: txt(a.yearsExperience, 3),
    responsibilities: txt(a.responsibilities, 4000),
    previousCertificate: refresher ? txt(a.previousCertificate, 2000) : "",
    readiness: READINESS.map((_, i) => one((Array.isArray(a.readiness) ? a.readiness : [])[i], YES_NO_NA)),
    gbLocation,
    outsideCountry: gbLocation === "NO" ? txt(a.outsideCountry, 80) : "",
    sponsor: gbLocation === "NO" ? txt(a.sponsor, 200) : "",
    gbIntention: gbLocation === "NO" ? a.gbIntention === true : false,
    adjustments,
    adjustmentDetails: adjustments === "YES" ? txt(a.adjustmentDetails, 4000) : "",
    english,
  };
  return { top, answers, declaration: b.declaration === true };
}

// Which step each box is on, so the form can open the right step after a server check
export const STEP_OF: Record<string, number> = {
  courseTitle: 1, certificate: 1, deliveryMethod: 1, firstName: 1, lastName: 1, dateOfBirth: 1, email: 1, phone: 1,
  address1: 1, city: 1, postcode: 1, country: 1, publication: 1,
  niNumber: 2, cscsNumber: 2, idType: 2, idDocument: 2, jobTitle: 2, supervisoryExperience: 2, yearsExperience: 2, responsibilities: 2,
  gbLocation: 3, gbIntention: 3, adjustments: 3,
  declaration: 4,
};
for (let i = 1; i <= 6; i++) STEP_OF[`readiness${i}`] = 3;
for (let i = 1; i <= 5; i++) STEP_OF[`e${i}`] = 4;

const todayUk = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });

export function validate(f: SspInput, docs: { kind: string }[]) {
  const t = f.top;
  const a = f.answers;
  const e: Record<string, string> = {};
  // Step 1
  if (!t.courseTitle) e.courseTitle = "Please choose your course";
  const cert = certKindFor(t.courseTitle);
  if (cert && !docs.some((d) => d.kind === cert)) e.certificate = `Please upload your existing ${cert === "SSSTS_CERT" ? "SSSTS" : "SMSTS"} certificate`;
  if (!t.deliveryMethod) e.deliveryMethod = "Please choose classroom or remote";
  if (!t.firstName) e.firstName = "Please enter your first name";
  if (!t.lastName) e.lastName = "Please enter your last name";
  const dob = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t.dateOfBirth);
  const real = dob && new Date(`${t.dateOfBirth}T12:00:00Z`).toISOString().slice(0, 10) === t.dateOfBirth;
  if (!real) e.dateOfBirth = "Please enter a real date of birth";
  else if (t.dateOfBirth > todayUk()) e.dateOfBirth = "Your date of birth cannot be in the future";
  else if (Number(dob![1]) < 1900) e.dateOfBirth = "Please check your date of birth";
  if (!EMAIL.test(t.email)) e.email = "Please enter a valid email address";
  if (t.phone.replace(/\D/g, "").length < 7) e.phone = "Please enter your mobile phone number";
  if (!t.address1) e.address1 = "Please enter your street address";
  if (!t.city) e.city = "Please enter your city";
  if (!t.postcode) e.postcode = "Please enter your postcode";
  else if (t.country === "United Kingdom" && !UK_POSTCODE.test(t.postcode)) e.postcode = "Please enter a valid UK postcode";
  if (!t.country) e.country = "Please choose your country";
  if (!t.publication) e.publication = "Please choose how you want your certificate";
  // Step 2
  if (!a.niNumber) e.niNumber = "Please enter your National Insurance Number";
  if (!a.cscsNumber) e.cscsNumber = "Please enter your CSCS Registration Number";
  if (!a.idType) e.idType = "Please choose your ID type";
  if (!docs.some((d) => d.kind === "ID")) e.idDocument = "Please upload an image or PDF of your photographic ID";
  if (!a.jobTitle) e.jobTitle = "Please enter your current job title";
  if (!a.supervisoryExperience) e.supervisoryExperience = "Please choose yes or no";
  if (a.yearsExperience && !/^\d{1,2}$/.test(a.yearsExperience)) e.yearsExperience = "Please enter a number of years";
  if (!a.responsibilities) e.responsibilities = "Please describe three responsibilities";
  // Step 3
  a.readiness.forEach((r, i) => {
    if (!r) e[`readiness${i + 1}`] = "Please choose an answer";
  });
  if (!a.gbLocation) e.gbLocation = "Please choose an answer";
  else if (a.gbLocation === "NO" && !a.gbIntention) e.gbIntention = "Please tick to confirm";
  if (!a.adjustments) e.adjustments = "Please choose yes or no";
  // Step 4
  a.english.forEach((ans, i) => {
    if (!ans) e[`e${i + 1}`] = ENGLISH[i].options.length ? "Please choose an answer" : "Please write your answer";
  });
  if (!f.declaration) e.declaration = "Please confirm the declaration before submitting your registration.";
  return e;
}

// Labels for the PDF and admin
export const LABELS: Record<string, Record<string, string>> = {
  deliveryMethod: { CLASSROOM: "Classroom", REMOTE: "Remote" },
  publication: { ELECTRONIC: "Electronic", PHYSICAL: "Physical copy" },
  idType: { PASSPORT: "Passport", UK_DRIVING_LICENCE: "UK driving licence", OTHER_PHOTO_ID: "Other accepted photo ID" },
  yesNo: { YES: "Yes", NO: "No" },
  yesNoNa: { YES: "Yes", NO: "No", NA: "Not applicable" },
  gbLocation: { YES: "Yes", NO: "No", NA_CLASSROOM: "Not applicable - classroom" },
  kind: { ID: "ID", SSSTS_CERT: "Existing SSSTS certificate", SMSTS_CERT: "Existing SMSTS certificate" },
};
