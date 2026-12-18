"use client";

import { useState } from "react";

type Row = { label: string; value: string };

const SUGGESTED = [
  "Awarding body",
  "Certificate",
  "Certificate valid for",
  "Assessment",
  "Entry requirements",
  "What to bring",
  "Class times",
  "Language",
  "Includes",
  "Who it is for",
];

function parse(text: string): Row[] {
  return (text ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, ...rest] = line.split("|");
      return { label: label.trim(), value: rest.join("|").trim() };
    });
}

const clean = (s: string) => s.replace(/[|\n]/g, " ").trim();

// Course facts as simple rows: a heading on the left and the answer on the right.
export default function DetailsField({ name, defaultValue }: { name: string; defaultValue?: string }) {
  const [rows, setRows] = useState<Row[]>(() => parse(defaultValue ?? ""));
  const value = rows.filter((r) => clean(r.label) && clean(r.value)).map((r) => `${clean(r.label)} | ${clean(r.value)}`).join("\n");
  const update = (i: number, patch: Partial<Row>) => setRows(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)));
  const unused = SUGGESTED.filter((s) => !rows.some((r) => r.label.trim().toLowerCase() === s.toLowerCase()));

  return (
    <div>
      <p className="label">Course facts shown to candidates</p>
      <p className="-mt-1 mb-3 text-xs text-ink/60">Each fact shows as one row in a table on the course page. Leave a row empty to hide it.</p>
      <input type="hidden" name={name} value={value} />
      {rows.length ? (
        <div className="border border-line bg-white">
          <div className="hidden grid-cols-[1fr_2fr_auto] gap-3 border-b border-line bg-[#f5f8fa] px-3 py-2 text-xs font-semibold text-ink/60 sm:grid">
            <span>Heading</span>
            <span>Answer</span>
            <span className="w-20" />
          </div>
          {rows.map((r, i) => (
            <div key={i} className="grid gap-2 border-b border-line p-3 last:border-0 sm:grid-cols-[1fr_2fr_auto] sm:items-center sm:gap-3">
              <input value={r.label} onChange={(e) => update(i, { label: e.target.value })} placeholder="e.g. What to bring" aria-label="Heading" className="input py-2" />
              <input value={r.value} onChange={(e) => update(i, { value: e.target.value })} placeholder="e.g. Photo ID and a pen" aria-label="Answer" className="input py-2" />
              <button type="button" onClick={() => setRows(rows.filter((_, n) => n !== i))} className="btn-outline btn-sm w-20 text-error">Remove</button>
            </div>
          ))}
        </div>
      ) : (
        <p className="border border-dashed border-line bg-white p-4 text-sm text-ink/60">No facts added yet. Tap one of the headings below to start.</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-ink/60">Quick add:</span>
        {unused.map((s) => (
          <button key={s} type="button" onClick={() => setRows([...rows, { label: s, value: "" }])} className="border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:border-brand hover:text-brand">
            + {s}
          </button>
        ))}
        <button type="button" onClick={() => setRows([...rows, { label: "", value: "" }])} className="border border-brand bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white">
          + Your own heading
        </button>
      </div>
    </div>
  );
}
