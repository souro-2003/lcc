import { clean } from "../util";

// Answers of the full CITB Health, Safety and Environment Test booking form.
// Text answers are saved in capital letters, as the paper form asks.

const pick = (v: unknown, allowed: string[], fallback = "") => {
  const s = clean(v, 40).toUpperCase();
  return allowed.includes(s) ? s : fallback;
};
const caps = (v: unknown, max = 120) => clean(v, max).toUpperCase();
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const ukToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });

export const CONTACT_OPTIONS = ["EMAIL", "POST", "REMIND_EMAIL", "REMIND_SMS", "DO_NOT_CONTACT"];

export function readHse(input: Record<string, unknown>) {
  const f = (input.form ?? {}) as Record<string, unknown>;
  const contactIn = Array.isArray(f.contact) ? f.contact.map((c) => clean(c, 20).toUpperCase()) : [];
  let contact = CONTACT_OPTIONS.filter((c) => contactIn.includes(c));
  if (contact.includes("DO_NOT_CONTACT")) contact = ["DO_NOT_CONTACT"];
  // No choice means email and text message, as the paper form says
  if (!contact.length) contact = ["EMAIL", "REMIND_EMAIL", "REMIND_SMS"];

  const data = {
    title: pick(f.title, ["MR", "MRS", "MISS", "MS", "OTHER"]),
    titleOther: caps(f.titleOther, 30),
    gender: pick(f.gender, ["MALE", "FEMALE"]),
    dateOfBirth: clean(f.dateOfBirth, 10),
    doorNo: caps(f.doorNo, 40),
    road: caps(f.road, 120),
    town: caps(f.town, 80),
    postcode: caps(f.postcode, 12),
    examName: pick(f.examName, ["OPERATIVE", "SUPERVISOR", "MAP", "OTHER"]),
    examOther: caps(f.examOther, 120),
    voiceOver: pick(f.voiceOver, ["YES", "NO"]),
    voiceLanguage: pick(f.voiceLanguage, ["ENGLISH", "PUNJABI", "OTHER"], "ENGLISH"),
    voiceOther: caps(f.voiceOther, 60),
    appointmentDate: clean(f.appointmentDate, 10),
    appointmentTime: pick(f.appointmentTime, ["MORNING", "AFTERNOON", "EVENING"]),
    nationality: pick(f.nationality, ["INDIAN", "PAKISTANI", "BRITISH", "OTHER"]),
    nationalityOther: caps(f.nationalityOther, 60),
    needTraining: pick(f.needTraining, ["YES", "NO"]),
    trainingDate: clean(f.trainingDate, 10),
    contact,
    citbRegNo: caps(f.citbRegNo, 40),
    uln: caps(f.uln, 40),
    levyNo: caps(f.levyNo, 40),
    bookedBefore: pick(f.bookedBefore, ["YES", "NO"]),
    niNumber: caps(f.niNumber, 20).replace(/\s+/g, ""),
    testingId: caps(f.testingId, 40),
    idType: pick(f.idType, ["PASSPORT", "DRIVING_LICENCE"]),
    idNumber: caps(f.idNumber, 10),
    nextOfKin: caps(f.nextOfKin, 200),
    heardFrom: pick(f.heardFrom, ["FRIEND", "GOOGLE", "SOCIAL_MEDIA", "CITB", "OTHER"]),
    heardOther: caps(f.heardOther, 80),
    pearsonConsent: f.pearsonConsent === true,
    // No choice means yes, as the paper form says
    citbContact: pick(f.citbContact, ["YES", "NO"], "YES"),
    declaration: f.declaration === true,
    // Typed full name, in place of the paper form's signature
    signature: caps(f.signature, 80),
  };
  // Ids of uploaded documents; checked and linked to the booking by the service
  const documents = Array.isArray(f.documents)
    ? [...new Set(f.documents.map((d) => clean((d as { id?: unknown })?.id ?? d, 40)).filter((d) => /^[a-z0-9]{20,40}$/.test(d)))].slice(0, 12)
    : [];

  const e: Record<string, string> = {};
  const today = ukToday();
  if (!data.title) e.title = "Please choose your title";
  if (!data.gender) e.gender = "Please choose your gender";
  if (!isDate(data.dateOfBirth)) e.dateOfBirth = "Please enter your date of birth";
  else {
    const age = (Date.parse(today) - Date.parse(data.dateOfBirth)) / (365.25 * 864e5);
    if (age < 14 || age > 100) e.dateOfBirth = "Please check your date of birth";
  }
  if (!data.doorNo) e.doorNo = "Please enter your door number";
  if (!data.road) e.road = "Please enter your road name";
  if (!data.town) e.town = "Please enter your town";
  if (!/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/.test(data.postcode)) e.postcode = "Please enter a valid UK postcode";
  if (!data.examName) e.examName = "Please choose the exam";
  else if (data.examName === "OTHER" && !data.examOther) e.examOther = "Please write the name of the exam";
  if (!data.voiceOver) e.voiceOver = "Please choose yes or no";
  else if (data.voiceOver === "YES" && data.voiceLanguage === "OTHER" && !data.voiceOther) e.voiceOther = "Please write the language";
  if (!isDate(data.appointmentDate)) e.appointmentDate = "Please choose a date for your test";
  else if (data.appointmentDate < today) e.appointmentDate = "Please choose a date from today";
  if (!data.appointmentTime) e.appointmentTime = "Please choose a time";
  if (!data.needTraining) e.needTraining = "Please choose yes or no";
  else if (data.needTraining === "YES") {
    if (!isDate(data.trainingDate)) e.trainingDate = "Please choose a date for your training";
    else if (data.trainingDate < today) e.trainingDate = "Please choose a date from today";
  }
  if (!data.idType) e.idType = "Please choose the ID you will bring";
  if (!data.pearsonConsent) e.pearsonConsent = "Please tick to give permission";
  if (!data.declaration) e.declaration = "Please tick to accept the declaration";
  if (data.signature.length < 3) e.signature = "Please type your full name as your signature";

  return { data, documents, errors: e };
}
