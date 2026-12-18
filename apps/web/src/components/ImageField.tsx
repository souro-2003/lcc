"use client";

import { useRef, useState } from "react";
import { uploadImage } from "@/lib/actions/admin";

// Upload a picture straight from the computer. The picture's link is saved with the form.
export default function ImageField({
  name,
  label,
  defaultValue,
  hint,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  hint?: string;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("This image is larger than 5 MB. Please use a smaller one.");
      return;
    }
    setBusy(true);
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    const res = await uploadImage(fd).catch(() => ({ ok: false, error: "Upload failed, please try again" }) as { ok: boolean; url?: string; error?: string });
    setBusy(false);
    if (res.ok && res.url) setUrl(res.url);
    else setError(res.error ?? "Upload failed, please try again");
  }

  return (
    <div>
      <p className="label">{label}</p>
      <input type="hidden" name={name} value={url} />
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex h-32 w-52 shrink-0 items-center justify-center overflow-hidden border border-line bg-neutral/30">
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-xs text-ink/50">No image</span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <button type="button" className="btn btn-sm" onClick={() => input.current?.click()} disabled={busy}>
            {busy ? "Uploading..." : url ? "Change image" : "Upload image"}
          </button>
          {url ? (
            <button type="button" className="btn-outline btn-sm" onClick={() => setUrl("")}>Remove image</button>
          ) : null}
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={choose} />
        </div>
      </div>
      {error ? <p className="mt-2 text-sm text-error">{error}</p> : null}
      <p className="mt-2 text-xs text-ink/60">{hint ?? "JPG, PNG, WebP or GIF, up to 5 MB."} Click Save below to keep the change.</p>
    </div>
  );
}
