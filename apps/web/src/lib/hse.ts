// Options and labels for the full CITB Health, Safety and Environment Test booking form.
// Used by the booking page, the admin booking page and the printed form.

export type HseForm = {
  title: string;
  titleOther: string;
  gender: string;
  dateOfBirth: string;
  doorNo: string;
  road: string;
  town: string;
  postcode: string;
  examName: string;
  examOther: string;
  voiceOver: string;
  voiceLanguage: string;
  voiceOther: string;
  appointmentDate: string;
  appointmentTime: string;
  nationality: string;
  nationalityOther: string;
  needTraining: string;
  trainingDate: string;
  contact: string[];
  citbRegNo: string;
  uln: string;
  levyNo: string;
  bookedBefore: string;
  niNumber: string;
  testingId: string;
  idType: string;
  idNumber: string;
  nextOfKin: string;
  heardFrom: string;
  heardOther: string;
  pearsonConsent: boolean;
  citbContact: string;
  // Typed full name in place of the paper form's signature
  signature: string;
  declaration: boolean;
  documents: { id: string; kind: "ID" | "OTHER"; name: string; thumb: string }[];
};

export const EMPTY_HSE: HseForm = {
  title: "",
  titleOther: "",
  gender: "",
  dateOfBirth: "",
  doorNo: "",
  road: "",
  town: "",
  postcode: "",
  examName: "",
  examOther: "",
  voiceOver: "",
  voiceLanguage: "ENGLISH",
  voiceOther: "",
  appointmentDate: "",
  appointmentTime: "MORNING",
  nationality: "",
  nationalityOther: "",
  needTraining: "",
  trainingDate: "",
  contact: ["EMAIL", "REMIND_EMAIL", "REMIND_SMS"],
  citbRegNo: "",
  uln: "",
  levyNo: "",
  bookedBefore: "",
  niNumber: "",
  testingId: "",
  idType: "",
  idNumber: "",
  nextOfKin: "",
  heardFrom: "",
  heardOther: "",
  pearsonConsent: false,
  citbContact: "YES",
  signature: "",
  declaration: false,
  documents: [],
};

type Opt = [value: string, label: string];

export const HSE_OPTIONS: Record<string, Opt[]> = {
  title: [["MR", "Mr"], ["MRS", "Mrs"], ["MISS", "Miss"], ["OTHER", "Other"]],
  gender: [["MALE", "Male"], ["FEMALE", "Female"]],
  examName: [["OPERATIVE", "Operative"], ["SUPERVISOR", "Supervisor"], ["MAP", "MAP (Managers and Professionals)"], ["OTHER", "Other"]],
  voiceOver: [["YES", "Yes, I need voice over (if available)"], ["NO", "No, I do not need voice over"]],
  voiceLanguage: [["ENGLISH", "English"], ["PUNJABI", "Punjabi"], ["OTHER", "Other"]],
  appointmentTime: [["MORNING", "Morning (8am to 12pm)"], ["AFTERNOON", "Afternoon (12pm to 4pm)"], ["EVENING", "Evening (4pm to 6:30pm)"]],
  nationality: [["INDIAN", "Indian"], ["PAKISTANI", "Pakistani"], ["BRITISH", "British"], ["OTHER", "Other"]],
  needTraining: [["YES", "Yes, I need training"], ["NO", "No, I do not need training"]],
  contact: [
    ["EMAIL", "Email: registration confirmation"],
    ["POST", "Post: registration confirmation"],
    ["REMIND_EMAIL", "Send reminder: via email"],
    ["REMIND_SMS", "Send reminder: via SMS"],
    ["DO_NOT_CONTACT", "DO NOT CONTACT"],
  ],
  bookedBefore: [["YES", "Yes"], ["NO", "No"]],
  idType: [["PASSPORT", "Passport"], ["DRIVING_LICENCE", "Driving licence"]],
  heardFrom: [["FRIEND", "Friend"], ["GOOGLE", "Google"], ["SOCIAL_MEDIA", "Social media"], ["CITB", "CITB"], ["OTHER", "Other"]],
  citbContact: [["YES", "Yes"], ["NO", "No"]],
};

export const optLabel = (key: string, value: string) => HSE_OPTIONS[key]?.find(([v]) => v === value)?.[1] ?? value;

// 2026-03-07 shown as 07/03/2026
export const dmy = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("/") : iso);

export const PEARSON_TEXT =
  "I give permission to the ITC, Learning Connect, to check my records carefully and to create a new candidate record if mine cannot be found. By signing, I accept the privacy policy of Pearson VUE, a business of NCS Pearson, Inc., on www.pearsonvue.com. By giving my personal information, I agree to the collection, use and transfer of my personal data to Pearson VUE, its authorised third parties and the test programme owners. Some test programme owners have their own privacy policies.";

export const CITB_CONTACT_TEXT =
  "CITB would like to contact you by email about related products and services that may be useful to you. Do you agree to be contacted in this way? If you make no choice, Yes is selected.";

export const DECLARATION_TEXT =
  "By signing, I accept the Terms and Conditions, Admission Policy, Privacy Policy and Cancellation Policy of Learning Connect Construction. To cancel your test, tell us by your registered email address at support@learningconnect.co.uk. You can cancel the booking up to 5 working days before the scheduled start date of the CITB test or training. During this period, you can change your decision for any reason, deciding not to enrol in the CITB HS&E test or training. When I paid using a credit or debit card, I understand that I agreed not to request a refund from the bank, as the payment was processed for the course or exam. Any fees paid to Learning Connect are non-refundable and non-adjustable if they fall outside the specified time frame as per Learning Connect's terms and cancellation policy. I understand and read the appeal and complaint procedure. I must bring a valid ID, passport or driving licence, on my scheduled test date. If I do not, I understand that the centre will not permit me to take the exam.";

export const ID_NOTE = "I must bring a valid passport or driving licence on the day of the test, the same ID I give on this form. If I do not, the centre will not let me take the test.";

// Answers as label and value pairs, for the admin booking page
export function hseRows(raw: Record<string, unknown> | undefined): [string, string][] {
  const f = { ...EMPTY_HSE, contact: [], ...(raw ?? {}) } as HseForm;
  const o = (k: string, v: string, other = "") => (v === "OTHER" && other ? `Other: ${other}` : v ? optLabel(k, v) : "");
  return [
    ["Title", o("title", f.title, f.titleOther)],
    ["Gender", o("gender", f.gender)],
    ["Date of birth", dmy(f.dateOfBirth)],
    ["Nationality", o("nationality", f.nationality, f.nationalityOther)],
    ["Home address", [f.doorNo, f.road, f.town, f.postcode].filter(Boolean).join(", ")],
    ["Exam name", o("examName", f.examName, f.examOther)],
    ["Voice over", f.voiceOver === "YES" ? `Yes, ${o("voiceLanguage", f.voiceLanguage, f.voiceOther)}` : f.voiceOver === "NO" ? "No" : ""],
    ["Test date and time", f.appointmentDate ? `${dmy(f.appointmentDate)}, ${o("appointmentTime", f.appointmentTime)}` : ""],
    ["Needs HS&E training", f.needTraining === "YES" ? `Yes, on ${dmy(f.trainingDate)}` : f.needTraining === "NO" ? "No" : ""],
    ["Contact by", f.contact.map((c) => optLabel("contact", c)).join(", ")],
    ["CITB registration number", f.citbRegNo],
    ["Unique Learner Number", f.uln],
    ["Employer CITB levy number", f.levyNo],
    ["Booked a HS&E test before", o("bookedBefore", f.bookedBefore)],
    ["NI number", f.niNumber],
    ["CITB Testing ID", f.testingId],
    ["ID to bring", [o("idType", f.idType), f.idNumber ? `ending ${f.idNumber}` : ""].filter(Boolean).join(", ")],
    ["Next of kin", f.nextOfKin],
    ["Heard about us from", o("heardFrom", f.heardFrom, f.heardOther)],
    ["Pearson VUE permission", f.pearsonConsent ? "Given" : "Not given"],
    ["CITB may contact by email", o("citbContact", f.citbContact)],
    ["Declaration", f.declaration ? "Accepted" : ""],
    ["Candidate signature", f.signature],
  ];
}
