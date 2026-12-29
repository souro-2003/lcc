// SSP course pre-registration: wording shared by the website form and the admin pages.
// The same questions and options are in apps/api/src/ssp/ssp-form.ts. The English answer key is staff only
// and lives in ssp-key.ts, which only admin pages import.

export const SSP_DELIVERY: Record<string, string> = { CLASSROOM: "Classroom", REMOTE: "Remote" };
export const SSP_PUBLICATION: Record<string, string> = { ELECTRONIC: "Electronic (default)", PHYSICAL: "Physical copy" };
export const SSP_STATUS: Record<string, string> = { NEW: "New", REVIEWED: "Reviewed", CONFIRMED: "Place confirmed", CANCELLED: "Cancelled" };

export const SSP_COURSES = ["SSSTS - 2 days", "SSSTS Refresher - 1 day", "SMSTS - 5 days", "SMSTS Refresher - 2 days"];
export const isRefresher = (course: string) => /Refresher/.test(course);
export const certKindFor = (course: string) =>
  course === "SSSTS Refresher - 1 day" ? "SSSTS_CERT" : course === "SMSTS Refresher - 2 days" ? "SMSTS_CERT" : "";

export const COUNTRIES = ["United Kingdom", "Ireland", "Other"];

export const ID_TYPES: [string, string][] = [
  ["PASSPORT", "Passport"],
  ["UK_DRIVING_LICENCE", "UK driving licence"],
  ["OTHER_PHOTO_ID", "Other accepted photo ID"],
];
export const YES_NO: [string, string][] = [["YES", "Yes"], ["NO", "No"]];
export const YES_NO_NA: [string, string][] = [["YES", "Yes"], ["NO", "No"], ["NA", "Not applicable"]];
export const GB_LOCATION: [string, string][] = [["YES", "Yes"], ["NO", "No"], ["NA_CLASSROOM", "Not applicable - classroom"]];

export const READINESS = [
  "Are you able to use a laptop or desktop computer for remote learning?",
  "Do you have a webcam available for remote learning?",
  "Do you have a microphone available for remote learning?",
  "Do you have reliable internet access for remote learning?",
  "Do you have a quiet room suitable for remote learning?",
  "Can you use a video meeting platform for remote learning sessions?",
];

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

export const DECLARATION_TEXT =
  "I confirm that the information I have provided is accurate and complete to the best of my knowledge, and I am happy to proceed with this registration. I understand that my registration information and uploaded documents, including photographic ID and certificates where applicable, will be held and used by Learning Connect and shared with CITB as required for course administration, identity verification, assessment, certification and relevant course records. I agree to attend and participate in the full course, show my original photographic ID and notify Learning Connect of any changes.";

export const DATA_USE_TEXT =
  "Learning Connect uses this information for training administration, identity verification, support and relevant course-body records. Access is restricted to authorised staff. Do not include detailed medical records.";

export const UPLOAD_RULES: Record<string, { max: number; label: string; limit: string }> = {
  ID: { max: 2048 * 1024, label: "Upload ID image or PDF", limit: "One file. JPG, JPEG, PNG or PDF, up to 2 MB (2,048 KB)." },
  SSSTS_CERT: { max: 10 * 1024 * 1024, label: "Upload your existing SSSTS certificate", limit: "One file. PDF, JPG, JPEG or PNG, up to 10 MB." },
  SMSTS_CERT: { max: 10 * 1024 * 1024, label: "Upload your existing SMSTS certificate", limit: "One file. PDF, JPG, JPEG or PNG, up to 10 MB." },
};

export const SSP_LABELS: Record<string, Record<string, string>> = {
  idType: Object.fromEntries(ID_TYPES),
  yesNo: Object.fromEntries(YES_NO),
  yesNoNa: Object.fromEntries(YES_NO_NA),
  gbLocation: Object.fromEntries(GB_LOCATION),
  kind: { ID: "Photographic ID", SSSTS_CERT: "Existing SSSTS certificate", SMSTS_CERT: "Existing SMSTS certificate" },
};

// 1990-03-07 shown as 07-03-1990
export const ukDate = (iso: string) => {
  const [y, m, d] = (iso ?? "").split("-");
  return y && m && d ? `${d}-${m}-${y}` : iso;
};
