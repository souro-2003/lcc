"use client";

import { useState } from "react";

// Google title and description for one page, with a live preview of the search result.
// Left empty, the site writes them itself (shown greyed in the boxes).
export default function SeoFields({
  title,
  description,
  autoTitle,
  autoDescription,
  url,
}: {
  title?: string;
  description?: string;
  autoTitle: string;
  autoDescription: string;
  url: string;
}) {
  const [t, setT] = useState(title ?? "");
  const [d, setD] = useState(description ?? "");
  const shownTitle = `${t || autoTitle} | Learning Connect`;
  const shownDesc = d || autoDescription;
  const count = (n: number, best: number, max: number) => (
    <span className={n > max ? "text-error" : n >= best ? "text-brand" : "text-ink/50"}>{n} characters, best {best} to {max}</span>
  );

  return (
    <fieldset className="space-y-4 border border-brand/20 bg-brand/[0.03] p-4">
      <legend className="px-1 text-sm font-semibold text-navy">How this course shows on Google</legend>
      <div className="bg-white p-4 shadow-sm">
        <p className="truncate text-xs text-ink/60">{url}</p>
        <p className="mt-1 line-clamp-1 text-lg text-[#1a0dab]">{shownTitle}</p>
        <p className="mt-1 line-clamp-2 text-sm text-ink/70">{shownDesc}</p>
      </div>
      <div>
        <label className="label" htmlFor="seoTitle">Google title (optional)</label>
        <input id="seoTitle" name="seoTitle" value={t} onChange={(e) => setT(e.target.value)} placeholder={autoTitle} className="input" maxLength={80} />
        <p className="mt-1 text-xs">{count(t.length, 30, 42)}. Keep it short: &quot;| Learning Connect&quot; is added at the end. Put the main search words first, for example &quot;SMSTS Course London&quot;.</p>
      </div>
      <div>
        <label className="label" htmlFor="seoDescription">Google description (optional)</label>
        <textarea id="seoDescription" name="seoDescription" value={d} onChange={(e) => setD(e.target.value)} placeholder={autoDescription} rows={3} className="input" maxLength={200} />
        <p className="mt-1 text-xs">{count(d.length, 120, 160)}. Say what people get, where, the price and why book with you.</p>
      </div>
      <p className="text-xs text-ink/60">Leave both empty and the site writes them from the course details, including London and the price.</p>
    </fieldset>
  );
}
