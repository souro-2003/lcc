import Link from "next/link";
import { notFound } from "next/navigation";
import { admin } from "@/lib/api";
import type { Course, CscsCard } from "@/lib/types";
import { deleteCard, saveCard } from "@/lib/actions/admin";

export default async function CardEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [c, courses] = await Promise.all([
    id === "new" ? null : admin<CscsCard | null>(`/admin/cards/${encodeURIComponent(id)}`),
    admin<Course[]>("/admin/courses"),
  ]);
  if (id !== "new" && !c) notFound();

  return (
    <div className="max-w-3xl space-y-5">
      <Link href="/admin/cards" className="text-sm font-semibold text-brand">Back to CSCS cards</Link>
      <h1 className="text-2xl font-semibold text-navy">{c ? "Edit card" : "Add a card"}</h1>
      <form action={saveCard} className="card space-y-5">
        <input type="hidden" name="id" value={c?.id ?? ""} />
        <input type="hidden" name="slug" value={c?.slug ?? ""} />
        <div>
          <label className="label" htmlFor="title">Card name</label>
          <input id="title" name="title" defaultValue={c?.title} className="input" placeholder="e.g. CSCS Blue Card - Skilled Worker" required />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="cardGroup">Group heading on the page</label>
            <input id="cardGroup" name="cardGroup" defaultValue={c?.cardGroup} className="input" placeholder="e.g. Skilled workers" />
          </div>
          <div>
            <label className="label" htmlFor="colour">Card colour</label>
            <input id="colour" name="colour" type="color" defaultValue={c?.colour ?? "#00a651"} className="input h-[47px] p-1" />
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="bandLabel">Words on the white strip of the card</label>
            <input id="bandLabel" name="bandLabel" defaultValue={c?.bandLabel} className="input" placeholder="e.g. SKILLED WORKER" />
          </div>
          <div>
            <label className="label" htmlFor="validity">Validity</label>
            <input id="validity" name="validity" defaultValue={c?.validity} className="input" placeholder="e.g. 5 years" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="summary">Short summary (shown on the card list)</label>
          <input id="summary" name="summary" defaultValue={c?.summary} className="input" maxLength={300} />
        </div>
        <div>
          <label className="label" htmlFor="body">Know more text (who it is for, what they need, anything they should know)</label>
          <textarea id="body" name="body" defaultValue={c?.body} rows={12} className="input" />
          <p className="mt-1 text-xs text-ink/60">Blank line for a new paragraph. Start a line with ## for a heading or with - for a bullet point.</p>
        </div>
        <div>
          <label className="label" htmlFor="requirements">Things to book first (one per line as Text | link)</label>
          <textarea id="requirements" name="requirements" defaultValue={c?.requirements} rows={3} className="input" placeholder={"CITB HS&E Test | /book/citb-hse-test"} />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="applyCourseSlug">Apply now takes payment through this course</label>
            <select id="applyCourseSlug" name="applyCourseSlug" defaultValue={c?.applyCourseSlug ?? "apply-for-cscs-card"} className="input">
              <option value="">No online application, show phone numbers</option>
              {courses.map((x) => <option key={x.id} value={x.slug}>{x.title}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="sortOrder">Display order</label>
            <input id="sortOrder" name="sortOrder" type="number" min="0" defaultValue={c?.sortOrder ?? 0} className="input" />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="isActive" defaultChecked={c ? c.isActive : true} className="h-4 w-4" /> Show this card on the website
        </label>
        <button className="btn">Save card</button>
      </form>
      {c ? (
        <form action={deleteCard}>
          <input type="hidden" name="id" value={c.id} />
          <button className="btn-outline text-error">Delete card</button>
        </form>
      ) : null}
    </div>
  );
}
