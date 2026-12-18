"use client";

import { useRef, useState } from "react";
import { uploadImage } from "@/lib/actions/admin";

// Upload a picture from the computer. The preview has the same shape as on the website,
// so the admin sees exactly what will be cropped.
export default function ImageField({
  name,
  label,
  defaultValue,
  hint,
  ratio = 16 / 9,
  size,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  hint?: string;
  ratio?: number;
  size?: string;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setError("This image is larger than 15 MB. Please use a smaller one.");
      return;
    }
    setBusy(true);
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    const res = await uploadImage(fd).catch(() => ({ ok: false, error: "Upload failed, please try again" }) as { ok: boolean; url?: string; error?: string });
    setBusy(false);
    if (res.ok && res.url) {
      setDims(null);
      setUrl(res.url);
    } else setError(res.error ?? "Upload failed, please try again");
  }

  const shape = ratio >= 1 ? `${Math.round(ratio * 100) / 100} : 1` : `1 : ${Math.round((1 / ratio) * 100) / 100}`;
  const off = dims ? Math.abs(dims.w / dims.h - ratio) / ratio > 0.12 : false;
  const small = dims && size ? dims.w < Number(size.split("x")[0]) * 0.6 : false;

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="label mb-0">{label}</p>
        <p className="text-xs font-semibold text-navy">
          Best size {size ?? ""} ({shape} shape)
        </p>
      </div>
      <input type="hidden" name={name} value={url} />
      <div className="mt-2 w-full max-w-2xl overflow-hidden border border-dashed border-teal bg-neutral/25" style={{ aspectRatio: String(ratio) }}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt=""
            className="h-full w-full object-cover"
            onLoad={(e) => setDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          />
        ) : (
          <button type="button" onClick={() => input.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink/60 hover:text-brand">
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" />
              <circle cx="9" cy="10" r="2" />
              <path d="M21 17l-5-5-9 8" />
            </svg>
            <span className="text-sm font-semibold">Click to upload</span>
          </button>
        )}
      </div>
      {dims ? (
        <p className={`mt-2 text-xs ${off || small ? "font-semibold text-error" : "text-ink/60"}`}>
          Your image is {dims.w} x {dims.h}.{" "}
          {off ? "Its shape is different, so the edges will be cropped as shown above." : small ? "It is quite small and may look blurry." : "Good fit."}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-sm" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? "Uploading..." : url ? "Change image" : "Upload image"}
        </button>
        {url ? (
          <button type="button" className="btn-outline btn-sm" onClick={() => { setUrl(""); setDims(null); }}>Remove image</button>
        ) : null}
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={choose} />
      </div>
      {error ? <p className="mt-2 text-sm text-error">{error}</p> : null}
      <p className="mt-2 text-xs text-ink/60">{hint ? `${hint} ` : ""}JPG, PNG, WebP or GIF, up to 15 MB. It is compressed automatically so pages load fast. Click Save below to keep the change. A replaced or removed picture is then deleted for good.</p>
    </div>
  );
}
