import Link from "next/link";
import { getSite, parsePairs } from "@/lib/settings";
import RichText from "@/components/RichText";
import Breadcrumbs from "@/components/Breadcrumbs";

export const revalidate = 60;

export const metadata = {
  title: "About Us: Construction Training Centre in Southall, London",
  description: "Learning Connect Construction helps people get onto site and move up with CSCS cards, CITB courses, NVQs and first aid in London.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const { settings } = await getSite();
  const points = parsePairs(settings.whyPoints);
  return (
    <>
      <Breadcrumbs items={[{ label: "About us", href: "/about" }]} />
      <section className="border-b border-line bg-hero">
        <div className="wrap py-12 lg:py-16">
          <h1 className="accent text-4xl font-semibold text-navy sm:text-5xl">About us</h1>
        </div>
      </section>
      <div className="wrap grid gap-10 py-12 lg:grid-cols-3">
        <div className="text-lg lg:col-span-2">
          <RichText text={settings.aboutText} />
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/courses" className="btn">See our courses</Link>
            <Link href="/contact" className="btn-outline">Contact us</Link>
          </div>
        </div>
        <ul className="space-y-4">
          {points.map((p) => (
            <li key={p.title} className="card border-t-4 border-t-teal">
              <p className="font-semibold text-navy">{p.title}</p>
              <p className="mt-1 text-[15px] text-ink/70">{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
