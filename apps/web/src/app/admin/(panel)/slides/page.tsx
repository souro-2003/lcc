import Link from "next/link";
import { admin } from "@/lib/api";
import type { Slide } from "@/lib/types";

export default async function SlidesAdmin({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const slides = await admin<Slide[]>("/admin/slides");
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-navy">Home banner</h1>
        <Link href="/admin/slides/new" className="btn">Add a slide</Link>
      </div>
      <p className="max-w-3xl text-sm text-ink/70">
        These slides fill the top of the home page. Each picture covers the full width with your title and button on the left.
        Slides change by themselves. The order number decides which comes first.
      </p>
      {saved ? <p className="bg-teal/15 p-3 text-sm text-navy">Saved. The home page is updated.</p> : null}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {slides.map((s) => (
          <div key={s.id} className="card overflow-hidden p-0">
            <div className="relative bg-navy" style={{ aspectRatio: "3 / 1" }}>
              {s.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-r from-navy/90 via-navy/50 to-transparent" />
              <p className="absolute inset-y-0 left-4 flex max-w-[70%] items-center text-lg font-bold uppercase leading-tight text-white">{s.title}</p>
            </div>
            <div className="flex items-center justify-between gap-3 p-4">
              <p className="text-sm text-ink/70">
                Order {s.sortOrder ?? 0}, {s.isActive ? <span className="font-semibold text-brand">On the website</span> : "Hidden"}
              </p>
              <Link href={`/admin/slides/${s.id}`} prefetch={false} className="btn-outline btn-sm">Edit</Link>
            </div>
          </div>
        ))}
        {!slides.length ? <p className="card text-ink/60">No slides yet. Add one to show a banner on the home page.</p> : null}
      </div>
    </div>
  );
}
