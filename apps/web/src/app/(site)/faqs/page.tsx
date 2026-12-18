import Link from "next/link";
import { getSite, parsePairs } from "@/lib/settings";
import JsonLd from "@/components/JsonLd";
import Breadcrumbs from "@/components/Breadcrumbs";

export const revalidate = 60;

export const metadata = {
  title: "Questions and Answers: Booking, CSCS Cards and Courses",
  description: "Answers to common questions about booking, deposits, CSCS cards, online and classroom courses at Learning Connect Construction.",
  alternates: { canonical: "/faqs" },
};

export default async function FaqsPage() {
  const { settings } = await getSite();
  const faqs = parsePairs(settings.faqs);
  return (
    <>
      <Breadcrumbs items={[{ label: "Questions and answers", href: "/faqs" }]} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.title, acceptedAnswer: { "@type": "Answer", text: f.text } })),
        }}
      />
      <section className="border-b border-line bg-hero">
        <div className="wrap py-12 lg:py-16">
          <h1 className="accent text-4xl font-semibold text-navy sm:text-5xl">Questions and answers</h1>
        </div>
      </section>
      <div className="wrap max-w-4xl py-12">
        {faqs.map((f) => (
          <details key={f.title} className="group border-b border-line py-5" open>
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-lg font-semibold text-navy [&::-webkit-details-marker]:hidden">
              {f.title}
              <span className="mt-0.5 text-xl leading-none text-brand group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <p className="mt-3 leading-relaxed text-ink/75">{f.text}</p>
          </details>
        ))}
        <p className="mt-10 text-ink/70">Still have a question? <Link href="/contact" className="link">Contact us</Link>.</p>
      </div>
    </>
  );
}
