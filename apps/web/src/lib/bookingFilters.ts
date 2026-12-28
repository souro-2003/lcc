// Filters on the admin bookings list. The same names are used by the list, the CSV download and the print view.
export const FILTER_KEYS = ["filter", "course", "type", "pay", "contacted", "from", "to", "q", "date"] as const;
export type BookingFilterValues = Partial<Record<(typeof FILTER_KEYS)[number], string>>;

export function filterQuery(values: BookingFilterValues | URLSearchParams) {
  const out = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const v = values instanceof URLSearchParams ? values.get(key) : values[key];
    if (v && v !== "all") out.set(key, v);
  }
  return out.toString();
}

export const STATUS_OPTIONS = [
  ["all", "All statuses"],
  ["unpaid", "Not paid (incl. form not finished)"],
  ["lead", "Form not finished"],
  ["partial", "Part paid"],
  ["paid", "Paid in full"],
  ["cancelled", "Cancelled"],
] as const;
