import Link from "next/link";
import { notFound } from "next/navigation";
import { admin } from "@/lib/api";
import type { ContentPage } from "@/lib/types";
import { deletePage, savePage } from "@/lib/actions/admin";

export default async function PageEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = id === "new" ? null : await admin<ContentPage | null>(`/admin/pages/${encodeURIComponent(id)}`);
  if (id !== "new" && !p) notFound();

  return (
    <div className="max-w-3xl space-y-5">
      <Link href="/admin/pages" className="text-sm font-semibold text-brand">Back to pages</Link>
      <h1 className="text-2xl font-semibold text-navy">{p ? "Edit page" : "Add a page"}</h1>
      <form action={savePage} className="card space-y-5">
        <input type="hidden" name="id" value={p?.id ?? ""} />
        <input type="hidden" name="slug" value={p?.slug ?? ""} />
        <div>
          <label className="label" htmlFor="title">Page title</label>
          <input id="title" name="title" defaultValue={p?.title} className="input" placeholder="e.g. Refund Policy" required />
        </div>
        <div>
          <label className="label" htmlFor="body">Page text</label>
          <textarea id="body" name="body" defaultValue={p?.body} rows={18} className="input" />
          <p className="mt-1 text-xs text-slate-500">Blank line for a new paragraph. Start a line with ## for a heading or with - for a bullet point.</p>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="showInFooter" defaultChecked={p ? p.showInFooter : true} className="h-4 w-4" /> Show link in the website footer
        </label>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="showAtBooking" defaultChecked={p ? p.showAtBooking : true} className="h-4 w-4" /> Candidate must accept this page when booking
        </label>
        <button className="btn">Save page</button>
      </form>
      {p ? (
        <form action={deletePage}>
          <input type="hidden" name="id" value={p.id} />
          <button className="btn-outline text-error">Delete page</button>
        </form>
      ) : null}
    </div>
  );
}
