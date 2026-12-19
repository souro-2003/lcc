// Shared wording for the SSP Registration form and its admin pages
export const SSP_DELIVERY: Record<string, string> = { CLASSROOM: "Classroom", REMOTE: "Remote (live online)" };
export const SSP_PUBLICATION: Record<string, string> = { ELECTRONIC: "Electronic (by email)", PHYSICAL: "Physical copy (by post)" };
export const SSP_STATUS: Record<string, string> = { NEW: "New", CONFIRMED: "Place confirmed", CANCELLED: "Cancelled" };

export const COUNTRIES = [
  "United Kingdom", "Ireland", "Albania", "Bangladesh", "Brazil", "Bulgaria", "Croatia", "Czech Republic", "Estonia", "France",
  "Germany", "Ghana", "Greece", "Hungary", "India", "Italy", "Latvia", "Lithuania", "Moldova", "Nepal", "Netherlands", "Nigeria",
  "Pakistan", "Poland", "Portugal", "Romania", "Slovakia", "Somalia", "Spain", "Sri Lanka", "Turkey", "Ukraine", "Other",
];

export const ukDate = (iso: string) => {
  const [y, m, d] = (iso ?? "").split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
};
