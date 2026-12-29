"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

// Delete button that only opens a confirmation dialog. The entry is deleted when Delete entry is pressed
// in the dialog. Cancel is focused first and changes nothing.
export default function DeleteEntryDialog({
  action,
  id,
  name,
  reference,
  back,
  label = "Delete entry",
  title = "Are you sure you want to delete this entry?",
  body,
  confirm = "Delete entry",
  buttonClass = "btn-outline btn-sm border-error/40 text-error hover:bg-error/5",
}: {
  action: (fd: FormData) => void | Promise<void>;
  id: string;
  name: string;
  reference: string;
  back?: string;
  label?: string;
  title?: string;
  body?: string;
  confirm?: string;
  buttonClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      cancel.current?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <button type="button" className={buttonClass} onClick={() => setOpen(true)}>
        {label}
      </button>
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === dialog.current && setOpen(false)}
        className="w-[min(92vw,520px)] border border-line bg-white p-0 text-left shadow-2xl backdrop:bg-navy/40"
        aria-labelledby={`del-${id}`}
      >
        <form action={action} className="p-6">
          <input type="hidden" name="id" value={id} />
          {back ? <input type="hidden" name="back" value={back} /> : null}
          <h2 id={`del-${id}`} className="text-lg font-semibold text-navy">{title}</h2>
          <dl className="mt-4 space-y-1 bg-[#f5f8fa] p-4 text-sm">
            <div className="flex gap-2"><dt className="w-24 shrink-0 font-semibold text-navy">Candidate:</dt><dd>{name}</dd></div>
            <div className="flex gap-2"><dt className="w-24 shrink-0 font-semibold text-navy">Reference:</dt><dd>{reference}</dd></div>
          </dl>
          <p className="mt-4 text-sm leading-relaxed text-ink/75">
            {body ??
              "This action will move this registration and its associated website-stored documents to Deleted entries. Previously downloaded or separately exported copies will not be removed."}
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button ref={cancel} type="button" className="btn-outline" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <ConfirmSubmit label={confirm} />
          </div>
        </form>
      </dialog>
    </>
  );
}

// Shows progress and cannot be pressed twice
function ConfirmSubmit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn !bg-error !bg-none hover:!bg-error/90 disabled:opacity-70">
      {pending ? "Deleting..." : label}
    </button>
  );
}
