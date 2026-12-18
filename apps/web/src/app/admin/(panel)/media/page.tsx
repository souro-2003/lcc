import { admin } from "@/lib/api";
import { deleteImage } from "@/lib/actions/admin";
import CopyLink from "@/components/CopyLink";
import MediaUploader from "@/components/MediaUploader";

type Media = { id: string; filename: string; size: number; originalSize: number; inUse: boolean; createdAt: string };

const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default async function MediaAdmin() {
  const items = await admin<Media[]>("/admin/media");
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold text-navy">Images</h1>
      <p className="max-w-3xl text-sm text-ink/70">
        Upload pictures here, then copy a picture&apos;s link into any box that asks for a photo link, such as the home page photo
        tiles or partner logos. Course and banner pictures can also be uploaded directly on their own pages.
      </p>
      <MediaUploader />
      <p className="text-sm text-ink/70">
        Every picture is compressed when it is uploaded, so pages stay fast. Pictures uploaded inside a course or settings form are
        deleted automatically when you replace or remove them. Pictures uploaded here stay until you delete them.
      </p>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((m) => (
          <div key={m.id} className="card p-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/media/${m.id}`} alt={m.filename} loading="lazy" className="h-44 w-full object-cover" />
            <div className="space-y-3 p-4">
              <p className="truncate text-sm font-semibold text-navy" title={m.filename}>{m.filename || "Image"}</p>
              <p className="text-xs text-ink/60">
                {kb(m.size)}
                {m.originalSize > m.size ? ` (was ${kb(m.originalSize)}, ${Math.round((1 - m.size / m.originalSize) * 100)}% smaller)` : ""}, added{" "}
                {new Date(m.createdAt).toLocaleDateString("en-GB", { timeZone: "Europe/London" })}
              </p>
              <span className={`badge ${m.inUse ? "bg-brand/10 text-brand" : "bg-neutral/60 text-ink/70"}`}>{m.inUse ? "Used on the website" : "Not used anywhere"}</span>
              <CopyLink value={`/media/${m.id}`} />
              <form action={deleteImage}>
                <input type="hidden" name="id" value={m.id} />
                <button className="text-sm font-semibold text-error hover:underline">Delete image</button>
              </form>
            </div>
          </div>
        ))}
        {!items.length ? <p className="card text-ink/60">No images uploaded yet.</p> : null}
      </div>
      <p className="text-xs text-ink/60">Deleting an image that is used on the website removes it from every page that uses it.</p>
    </div>
  );
}
