"use client";

import { useRef, useState } from "react";
import { uploadBookingDoc } from "@/lib/actions/booking";

export type UploadedDoc = { id: string; kind: "ID" | "OTHER"; name: string; thumb: string };

const MAX_SIDE = 2000;
const MAX_PDF_PAGES = 4;

// Draws a picture onto a canvas no bigger than 2000 pixels and returns a JPEG
function toJpeg(src: CanvasImageSource, w: number, h: number): Promise<Blob> {
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return new Promise((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("convert"))), "image/jpeg", 0.85));
}

async function imageToJpeg(file: File) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const out = await toJpeg(bmp, bmp.width, bmp.height);
  bmp.close();
  return [out];
}

// Each PDF page becomes one picture, so it shows in the admin PDF
async function pdfToJpegs(file: File) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: Blob[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, MAX_PDF_PAGES); n++) {
    const page = await doc.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(2.5, MAX_SIDE / Math.max(base.width, base.height)) });
    const c = document.createElement("canvas");
    c.width = Math.round(viewport.width);
    c.height = Math.round(viewport.height);
    await page.render({ canvasContext: c.getContext("2d")!, viewport }).promise;
    pages.push(await toJpeg(c, c.width, c.height));
  }
  await doc.destroy();
  return pages;
}

type Props = {
  kind: "ID" | "OTHER";
  label: string;
  hint: string;
  required?: boolean;
  max: number;
  docs: UploadedDoc[];
  onChange: (docs: UploadedDoc[]) => void;
  error?: string;
};

export default function DocUpload({ kind, label, hint, required, max, docs, onChange, error }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const mine = docs.filter((d) => d.kind === kind);

  async function pick(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setMsg("");
    let next = [...docs];
    try {
      for (const file of Array.from(files)) {
        const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
        if (!isPdf && !file.type.startsWith("image/")) {
          setMsg(`${file.name} is not a photo or PDF.`);
          continue;
        }
        let parts: Blob[];
        try {
          parts = isPdf ? await pdfToJpegs(file) : await imageToJpeg(file);
        } catch {
          setMsg(`We could not open ${file.name}. Please take a photo of it or save it as JPG or PDF.`);
          continue;
        }
        for (const [i, part] of parts.entries()) {
          if (next.filter((d) => d.kind === kind).length >= max) {
            setMsg(`You can upload up to ${max} ${max === 1 ? "picture" : "pictures"} here.`);
            break;
          }
          const name = parts.length > 1 ? `${file.name} (page ${i + 1})` : file.name;
          const fd = new FormData();
          fd.append("kind", kind);
          fd.append("file", part, name);
          const res = await uploadBookingDoc(fd);
          if (!res.ok || !res.id) {
            setMsg(res.error ?? "Upload failed. Please try again.");
            continue;
          }
          next = [...next, { id: res.id, kind, name, thumb: URL.createObjectURL(part) }];
          onChange(next);
        }
      }
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="sm:col-span-2">
      <span className="label">
        {label} {required ? <span className="text-error" aria-hidden="true">*</span> : <span className="text-xs font-normal text-ink/50">(optional)</span>}
      </span>
      <p className="mb-2 text-xs text-ink/60">{hint}</p>
      <div className="flex flex-wrap gap-3">
        {mine.map((d) => (
          <figure key={d.id} className="relative w-28 border border-line bg-white p-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.thumb} alt={d.name} className="h-20 w-full object-cover" />
            <figcaption className="mt-1 truncate text-[11px] text-ink/70" title={d.name}>{d.name}</figcaption>
            <button
              type="button"
              onClick={() => onChange(docs.filter((x) => x.id !== d.id))}
              className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center bg-error text-sm font-bold text-white"
              aria-label={`Remove ${d.name}`}
            >
              ×
            </button>
          </figure>
        ))}
        {mine.length < max ? (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            className={`flex h-[110px] w-28 flex-col items-center justify-center gap-1 border-2 border-dashed text-xs font-semibold transition ${error ? "border-error text-error" : "border-brand/40 text-brand hover:bg-brand/5"}`}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {busy ? "Uploading..." : "Add file"}
          </button>
        ) : null}
      </div>
      <input ref={input} type="file" accept="image/*,application/pdf,.pdf" multiple={max > 1} className="hidden" onChange={(e) => pick(e.target.files)} />
      {msg ? <p className="mt-1 text-sm text-error">{msg}</p> : null}
      {error ? <p className="mt-1 text-sm font-medium text-error">{error}</p> : null}
    </div>
  );
}
