import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import RichText from "@/components/RichText";

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await db.contentPage.findUnique({ where: { slug } });
  if (!page) notFound();
  return (
    <div className="wrap max-w-3xl py-10">
      <h1 className="text-3xl font-bold text-navy">{page.title}</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated {page.updatedAt.toLocaleDateString("en-GB")}</p>
      <div className="card mt-6">
        <RichText text={page.body} />
      </div>
    </div>
  );
}
