"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { uploadImage } from "@/lib/actions/admin";

export default function MediaUploader() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    let done = 0;
    const failed: string[] = [];
    for (const file of files) {
      if (file.size > 15 * 1024 * 1024) {
        failed.push(`${file.name} (over 15 MB)`);
        continue;
      }
      const fd = new FormData();
      fd.append("file", file);
      // Kept in the Images library until deleted there
      fd.append("library", "true");
      const res = await uploadImage(fd).catch(() => ({ ok: false }));
      if (res.ok) done++;
      else failed.push(file.name);
    }
    setBusy(false);
    setMessage(`${done} uploaded.${failed.length ? ` Not uploaded: ${failed.join(", ")}.` : ""}`);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <label className={`btn cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
        {busy ? "Uploading..." : "Upload images"}
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={choose} />
      </label>
      {message ? <p className="text-sm text-ink/70">{message}</p> : null}
    </div>
  );
}
