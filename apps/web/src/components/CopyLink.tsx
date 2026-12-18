"use client";

import { useState } from "react";

export default function CopyLink({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex">
      <input readOnly value={value} className="input min-w-0 py-2 text-xs" onFocus={(e) => e.target.select()} />
      <button
        type="button"
        className="btn-outline btn-sm shrink-0"
        onClick={() => {
          navigator.clipboard?.writeText(value).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
