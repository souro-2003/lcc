// Same as apps/web/src/lib/dates.ts, so the API checks the date a candidate picked.
// Course dates are saved one per line as "2027-01-09|09:00|16:00|note".
// Older free text lines are still shown as typed.

export type DateRow = { date: string; start: string; end: string; note: string };

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function parseDateLines(text: string): DateRow[] {
  return (text ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [date = "", start = "", end = "", ...rest] = line.split("|").map((p) => p.trim());
      if (ISO.test(date)) return { date, start, end, note: rest.join(" ") };
      return { date: "", start: "", end: "", note: line };
    });
}

export function toDateLines(rows: DateRow[]) {
  return rows
    .filter((r) => r.date || r.note.trim())
    .map((r) => (r.date ? [r.date, r.start, r.end, r.note.replace(/[|\n]/g, " ").trim()].join("|") : r.note.replace(/[|\n]/g, " ").trim()))
    .join("\n");
}

function time(t: string) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t);
  if (!m) return "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]}${h < 12 ? "am" : "pm"}`;
}

// Several chosen dates are saved on a booking joined with this
export const DATE_SEP = "; ";

export function formatRow(r: DateRow) {
  if (!r.date) return r.note.replace(/;/g, ",");
  const [y, mo, d] = r.date.split("-").map(Number);
  const day = DAYS[new Date(Date.UTC(y, mo - 1, d)).getUTCDay()];
  let out = `${day} ${d} ${MONTHS[mo - 1]} ${y}`;
  const s = time(r.start);
  const e = time(r.end);
  if (s) out += `, ${s}${e ? ` to ${e}` : ""} UK time`;
  if (r.note) out += ` (${r.note.replace(/;/g, ",")})`;
  return out;
}

// Current UK time as HH:MM
export function ukNow() {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
}

// Today's date in London as YYYY-MM-DD
export function todayLondon() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
}

// Dates still to come, sorted, ready to show. Past dates drop off by themselves.
export function upcoming(text: string) {
  const today = todayLondon();
  const rows = parseDateLines(text).filter((r) => !r.date || r.date >= today);
  rows.sort((a, b) => (a.date && b.date ? (a.date + a.start).localeCompare(b.date + b.start) : 0));
  return rows;
}

export function upcomingLabels(text: string) {
  return upcoming(text).map(formatRow);
}
