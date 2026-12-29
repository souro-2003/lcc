"use client";

import { useEffect, useState } from "react";

// Tick boxes for deleting several rows at once. The row tick boxes belong to the hidden form by its id.
type Props = { formId: string; action: (fd: FormData) => Promise<void>; back: string; noun: string; soft?: boolean };

export function BulkDeleteBar({ formId, action, back, noun, soft }: Props) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const update = () => setCount(document.querySelectorAll(`input[form="${formId}"][name="ids"]:checked`).length);
    document.addEventListener("change", update);
    update();
    return () => document.removeEventListener("change", update);
  }, [formId]);

  return (
    <form id={formId} action={action} className={`flex items-center justify-between gap-4 border border-error/30 bg-error/5 px-4 py-3 text-sm ${count ? "" : "hidden"}`}>
      <input type="hidden" name="back" value={back} />
      <span className="font-medium text-navy">
        {count} {noun}
        {count === 1 ? "" : "s"} selected
      </span>
      <button
        type="submit"
        className="btn btn-sm !bg-error !shadow-none hover:!bg-error/90"
        onClick={(e) => {
          if (!window.confirm(soft ? `Move ${count} ${noun}${count === 1 ? "" : "s"} and their documents to Deleted entries? They can be restored from there.` : `Delete ${count} ${noun}${count === 1 ? "" : "s"} for good? This cannot be undone.`)) e.preventDefault();
        }}
      >
        Delete selected
      </button>
    </form>
  );
}

export function SelectAll({ formId }: { formId: string }) {
  return (
    <input
      type="checkbox"
      aria-label="Select all"
      className="h-4 w-4 accent-[#0065bd]"
      onChange={(e) => {
        document.querySelectorAll<HTMLInputElement>(`input[form="${formId}"][name="ids"]`).forEach((box) => (box.checked = e.target.checked));
        document.dispatchEvent(new Event("change"));
      }}
    />
  );
}
