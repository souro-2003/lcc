import Link from "next/link";
import { notFound } from "next/navigation";
import { admin } from "@/lib/api";
import type { Slide } from "@/lib/types";
import { deleteSlide, saveSlide } from "@/lib/actions/admin";
import ImageField from "@/components/ImageField";

export default async function SlideEdit({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const s = id === "new" ? null : await admin<Slide | null>(`/admin/slides/${encodeURIComponent(id)}`);
  if (id !== "new" && !s) notFound();

  return (
    <div className="space-y-5">
      <Link href="/admin/slides" className="text-sm font-semibold text-brand">Back to Home banner</Link>
      <h1 className="text-2xl font-semibold text-navy">{s ? "Edit slide" : "Add a slide"}</h1>
      {error ? <p className="bg-error/10 p-3 text-sm text-error">Please enter a title.</p> : null}
      <form action={saveSlide} className="card space-y-5">
        <input type="hidden" name="id" value={s?.id ?? ""} />
        <ImageField
          name="image"
          label="Banner picture (fills the whole banner)"
          defaultValue={s?.image}
          ratio={3}
          size="1920 x 640"
          hint="Use a wide photo without words on it. The left side sits behind your title, so keep the main subject on the right."
        />
        <div>
          <label className="label" htmlFor="kicker">Small line above the title (optional)</label>
          <input id="kicker" name="kicker" defaultValue={s?.kicker} className="input" placeholder="e.g. Green Card - Blue Card - Gold Card" maxLength={80} />
        </div>
        <div>
          <label className="label" htmlFor="title">Title</label>
          <input id="title" name="title" defaultValue={s?.title} className="input" placeholder="e.g. Get your CSCS card" maxLength={150} required />
        </div>
        <div>
          <label className="label" htmlFor="text">Short text under the title (optional)</label>
          <textarea id="text" name="text" defaultValue={s?.text} rows={2} className="input" maxLength={300} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="buttonText">Button text</label>
            <input id="buttonText" name="buttonText" defaultValue={s?.buttonText} className="input" placeholder="e.g. Book now" maxLength={60} />
          </div>
          <div>
            <label className="label" htmlFor="buttonLink">Button link</label>
            <input id="buttonLink" name="buttonLink" defaultValue={s?.buttonLink} className="input" placeholder="e.g. /book/smsts-online" />
            <p className="mt-1 text-xs text-ink/60">For a course use /book/ plus its web address name from the Courses page.</p>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="sortOrder">Order (lowest shows first)</label>
            <input id="sortOrder" name="sortOrder" type="number" min="0" defaultValue={s?.sortOrder ?? 0} className="input" />
          </div>
          <label className="flex items-center gap-2 self-end pb-3 text-sm font-medium">
            <input type="checkbox" name="isActive" defaultChecked={s ? s.isActive : true} className="h-4 w-4" />
            Show on the website
          </label>
          <label className="flex items-center gap-2 self-end pb-3 text-sm font-medium">
            <input type="checkbox" name="showQuickButtons" defaultChecked={s?.showQuickButtons} className="h-4 w-4" />
            Also show the quick buttons
          </label>
        </div>
        <p className="text-xs text-ink/60">
          Quick buttons (Book CSCS Green Card, SSSTS, SMSTS and so on) are set on the Home page and contact page.
        </p>
        <button className="btn">Save slide</button>
      </form>
      {s ? (
        <form action={deleteSlide}>
          <input type="hidden" name="id" value={s.id} />
          <button className="text-sm font-semibold text-error hover:underline">Delete this slide</button>
        </form>
      ) : null}
    </div>
  );
}
