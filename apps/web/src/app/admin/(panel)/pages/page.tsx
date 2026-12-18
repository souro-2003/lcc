import Link from "next/link";
import { admin } from "@/lib/api";
import type { ContentPage } from "@/lib/types";

export default async function PagesAdmin() {
  const pages = await admin<ContentPage[]>("/admin/pages");
  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-navy">Terms and policies</h1>
        <Link href="/admin/pages/new" className="btn">Add a page</Link>
      </div>
      <div className="space-y-3">
        {pages.map((p) => (
          <div key={p.id} className="card flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-navy">{p.title}</p>
              <p className="text-xs text-slate-500">
                /policies/{p.slug}, updated {new Date(p.updatedAt).toLocaleDateString("en-GB")}
                {p.showAtBooking ? ", candidate must accept when booking" : ""}
              </p>
            </div>
            <Link href={`/admin/pages/${p.id}`} className="btn-outline btn-sm">Edit</Link>
          </div>
        ))}
        {!pages.length ? <p className="card text-slate-600">No pages yet.</p> : null}
      </div>
    </div>
  );
}
