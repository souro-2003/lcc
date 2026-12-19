import type { Metadata } from "next";
import { Suspense } from "react";
import Breadcrumbs from "@/components/Breadcrumbs";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cached } from "@/lib/api";
import { getSite, parseLinks } from "@/lib/settings";
import type { Course, CscsCard } from "@/lib/types";
import BookingForm from "@/components/BookingForm";
import CardVisual from "@/components/CardVisual";
import RichText from "@/components/RichText";

export const revalidate = 60;

// Built on first visit, then served from cache.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const card = await cached<CscsCard | null>(`/public/cards/${encodeURIComponent(slug)}`, null);
  if (!card) return { title: "Card not found" };
  return {
    title: `${card.title}: How to Apply in London, Validity and Requirements`,
    description: `${card.summary}${card.validity ? ` Valid for ${card.validity}.` : ""} Check what you need and apply online in London.`,
    alternates: { canonical: `/cscs-cards/${card.slug}` },
  };
}

export default async function CscsCardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [card, site] = await Promise.all([
    cached<CscsCard | null>(`/public/cards/${encodeURIComponent(slug)}`, null, true),
    getSite(),
  ]);
  if (!card) notFound();

  // The application is taken through the course chosen for this card in the admin panel
  const course = card.applyCourseSlug
    ? await cached<Course | null>(`/public/courses/${encodeURIComponent(card.applyCourseSlug)}`, null)
    : null;
  const requirements = parseLinks(card.requirements);
  const policies = site.pages.filter((p) => p.showAtBooking).map((p) => ({ slug: p.slug, title: p.title }));
  const { phone1, phone2, hours } = site.settings;

  return (
    <div className="bg-soft">
      <div className="wrap py-10">
        <Breadcrumbs items={[{ label: "CSCS card types", href: "/cscs-cards" }, { label: card.title }]} />
        <div className="grid gap-10 lg:grid-cols-2">
          <section>
            <div className="grid items-center gap-6 sm:grid-cols-2">
              <CardVisual colour={card.colour} label={card.bandLabel || card.title} />
              <div>
                {card.cardGroup ? <span className="badge">{card.cardGroup}</span> : null}
                <h1 className="mt-3 text-3xl font-semibold text-navy sm:text-4xl">{card.title}</h1>
                {card.summary ? <p className="mt-3 text-lg text-ink/70">{card.summary}</p> : null}
              </div>
            </div>

            <dl className="mt-8 border border-line bg-white">
              {(
                [
                  ["Validity", card.validity],
                  ["Card group", card.cardGroup],
                  ["Apply by phone", [phone1, phone2].filter(Boolean).join(" or ")],
                  ["Phone lines open", hours],
                ] as [string, string][]
              )
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="flex gap-4 border-b border-line px-4 py-3 text-[15px] last:border-0">
                    <dt className="-my-3 -ml-4 w-44 shrink-0 bg-neutral/60 px-4 py-3 font-semibold text-navy">{label}</dt>
                    <dd className="text-ink/80">{value}</dd>
                  </div>
                ))}
            </dl>

            {card.body ? (
              <div className="mt-6 border border-line bg-white p-6 text-[15px]">
                <RichText text={card.body} />
              </div>
            ) : null}

            {requirements.length ? (
              <div className="mt-6">
                <h2 className="accent text-xl font-semibold text-navy">What you may need to book first</h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {requirements.map((r) => (
                    <div key={r.href + r.label} className="card flex flex-col border-t-4 border-t-teal">
                      <p className="font-semibold text-navy">{r.label}</p>
                      <Link href={r.href} className="btn-outline btn-sm mt-4 self-start">Book now</Link>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          <section id="apply" className="scroll-mt-28 lg:sticky lg:top-28 lg:self-start">
            {course ? (
              <Suspense fallback={<div className="card h-96 animate-pulse" />}>
                <BookingForm
                  course={{
                    id: course.id,
                    title: `${card.title} application`,
                    pricePence: course.pricePence,
                    allowPartial: course.allowPartial,
                    depositPence: course.depositPence,
                    dates: [],
                  }}
                  policies={policies}
                  cardType={card.title}
                  heading="Apply for this card"
                />
              </Suspense>
            ) : (
              <div className="card">
                <h2 className="text-2xl font-semibold text-navy">Apply for this card</h2>
                <p className="mt-3 text-ink/70">
                  Call us on {[phone1, phone2].filter(Boolean).join(" or ")} and our team will complete your application with you.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
