"use client";

import { useEffect, useState } from "react";
import { formatRow, parseDateLines, toDateLines, todayLondon, ukNow, type DateRow } from "@/lib/dates";

const empty: DateRow = { date: "", start: "09:00", end: "16:00", note: "" };

// Pick each course date from a calendar and times from a clock.
export default function DatesField({
  name,
  defaultValue,
  counts,
  bookingsLink,
}: {
  name: string;
  defaultValue?: string;
  counts?: Record<string, { paid: number; unpaid: number }>;
  bookingsLink?: string;
}) {
  const [rows, setRows] = useState<DateRow[]>(() => parseDateLines(defaultValue ?? ""));
  const [now, setNow] = useState("");
  useEffect(() => {
    const tick = () => setNow(`${ukNow()} on ${todayLondon().split("-").reverse().join("/")}`);
    tick();
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, []);
  const update = (i: number, patch: Partial<DateRow>) => setRows(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)));

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="label mb-0">Course dates</p>
        <p className="text-xs font-semibold text-navy">All times are UK time (London){now ? `. It is now ${now} in the UK.` : ""}</p>
      </div>
      <input type="hidden" name={name} value={toDateLines(rows)} />
      <div className="mt-2 space-y-3">
        {rows.map((r, i) => (
          <div key={i} className="grid gap-3 border border-line bg-white p-3 sm:grid-cols-[1.2fr_1fr_1fr_2fr_auto] sm:items-end">
            <label className="text-xs font-semibold text-ink/70">
              Date
              <input type="date" value={r.date} onChange={(e) => update(i, { date: e.target.value })} className="input mt-1 py-2" />
            </label>
            <label className="text-xs font-semibold text-ink/70">
              Start (UK time)
              <input type="time" value={r.start} onChange={(e) => update(i, { start: e.target.value })} className="input mt-1 py-2" />
            </label>
            <label className="text-xs font-semibold text-ink/70">
              End (UK time)
              <input type="time" value={r.end} onChange={(e) => update(i, { end: e.target.value })} className="input mt-1 py-2" />
            </label>
            <label className="text-xs font-semibold text-ink/70">
              Note (optional)
              <input value={r.note} onChange={(e) => update(i, { note: e.target.value })} placeholder="e.g. then 7, 13, 14 and 20 Feb" className="input mt-1 py-2" />
            </label>
            <button type="button" onClick={() => setRows(rows.filter((_, n) => n !== i))} className="btn-outline btn-sm text-error" aria-label="Remove this date">
              Remove
            </button>
            {r.date && r.start && r.end && r.end <= r.start ? (
              <p className="text-xs font-semibold text-error sm:col-span-5">The end time is before the start time. Please check the times.</p>
            ) : null}
            {r.date && r.date < todayLondon() ? (
              <p className="text-xs font-semibold text-error sm:col-span-5">This date has passed, so it will not show on the website.</p>
            ) : null}
            {r.date || r.note ? <p className="text-xs text-ink/60 sm:col-span-5">Shows as: {formatRow(r)}</p> : null}
            {(() => {
              const n = counts?.[formatRow(r)];
              if (!n || !(r.date || r.note)) return null;
              return (
                <p className="text-xs font-semibold text-navy sm:col-span-5">
                  Chosen by {n.paid + n.unpaid} candidate{n.paid + n.unpaid === 1 ? "" : "s"}: {n.paid} paid, {n.unpaid} not paid yet.
                  {bookingsLink ? (
                    <a href={`${bookingsLink}&date=${encodeURIComponent(formatRow(r))}`} className="ml-2 text-brand underline">See them</a>
                  ) : null}
                </p>
              );
            })()}
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setRows([...rows, { ...empty }])} className="btn-outline btn-sm mt-3">
        Add a date
      </button>
      <p className="mt-2 text-xs text-ink/60">Past dates are hidden from the website automatically. Leave empty if the course has no fixed dates.</p>
    </div>
  );
}
