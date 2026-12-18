import { notFound } from "next/navigation";
import { cached } from "@/lib/api";
import type { ContentPage } from "@/lib/types";
import RichText from "@/components/RichText";

export const revalidate = 60;

// Built on first visit, then served from cache.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await cached<ContentPage | null>(`/public/pages/${encodeURIComponent(slug)}`, null);
  return { title: page?.title ?? "Page", alternates: { canonical: `/policies/${slug}` } };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await cached<ContentPage | null>(`/public/pages/${encodeURIComponent(slug)}`, null, true);
  if (!page) notFound();
  return (
    <div className="wrap max-w-3xl py-10">
      <h1 className="text-3xl font-semibold text-navy">{page.title}</h1>
      <p className="mt-2 text-sm text-ink/60">Last updated {new Date(page.updatedAt).toLocaleDateString("en-GB", { timeZone: "Europe/London" })}</p>
      <div className="card mt-6">
        <RichText text={page.body} />
      </div>
    </div>
  );
}
