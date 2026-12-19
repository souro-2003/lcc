import type { Metadata } from "next";
import Link from "next/link";
import { cached } from "@/lib/api";
import { getSite } from "@/lib/settings";
import SspForm from "@/components/SspForm";
import Breadcrumbs from "@/components/Breadcrumbs";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "SSP Registration: CITB Site Safety Plus Pre-Registration",
  description:
    "Pre-register for your CITB Site Safety Plus course (SMSTS, SSSTS and more) with Learning Connect in London. Classroom in Southall or remote. Takes 3 minutes.",
  alternates: { canonical: "/ssp-registration" },
};

export default async function SspRegistrationPage() {
  const [courses, site] = await Promise.all([cached<{ id: string; title: string; type: string }[]>("/public/ssp/courses", []), getSite()]);
  const s = site.settings;
  return (
    <div className="bg-[#f5f8fa]">
      <Breadcrumbs items={[{ label: "SSP Registration", href: "/ssp-registration" }]} />
      <div className="wrap grid gap-8 py-10 lg:grid-cols-[1fr_340px]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal">CITB Site Safety Plus</p>
          <h1 className="accent mt-2 text-3xl font-semibold text-navy sm:text-4xl">Course pre-registration</h1>
          <p className="mt-4 max-w-2xl text-ink/70">
            Complete this pre-registration form for your selected course. Your place and delivery arrangements are confirmed only after
            confirmation from Learning Connect.
          </p>
          <div className="mt-8">
            <SspForm courses={courses} />
          </div>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-36 lg:self-start">
          <div className="border border-line bg-white p-6">
            <h2 className="font-semibold text-navy">What happens next</h2>
            <ol className="mt-3 space-y-3 text-sm text-ink/70">
              <li><b className="text-navy">1.</b> You get a reference straight away.</li>
              <li><b className="text-navy">2.</b> Our team checks your details and calls or emails you.</li>
              <li><b className="text-navy">3.</b> We confirm your place, dates and delivery.</li>
            </ol>
          </div>
          <div className="border border-line bg-white p-6 text-sm">
            <h2 className="font-semibold text-navy">Questions?</h2>
            <p className="mt-2 text-ink/70">Call <a href={`tel:${s.phone1.replace(/\s/g, "")}`} className="link">{s.phone1}</a>, {s.hours.toLowerCase()}.</p>
            <p className="mt-2 text-ink/70">Or book and pay online on any <Link href="/citb-courses" className="link">CITB course page</Link>.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
