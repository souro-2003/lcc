import type { Metadata } from "next";
import { getSite } from "@/lib/settings";
import SspForm from "@/components/SspForm";
import Breadcrumbs from "@/components/Breadcrumbs";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Learning Connect | Course Pre-Registration",
  description:
    "Pre-register for your CITB Site Safety Plus course (SSSTS, SMSTS and refreshers) with Learning Connect in London. Classroom in Southall or remote. No account needed.",
  alternates: { canonical: "/ssp-registration" },
};

export default async function SspRegistrationPage() {
  const site = await getSite();
  const s = site.settings;
  return (
    <div className="bg-[#f5f8fa]">
      <Breadcrumbs items={[{ label: "SSP Registration", href: "/ssp-registration" }]} />
      <div className="wrap grid gap-8 py-10 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal">CITB Site Safety Plus</p>
          <h1 className="accent mt-2 text-3xl font-semibold text-navy sm:text-4xl">Course Pre-Registration</h1>
          <p className="mt-4 max-w-3xl text-ink/70">
            Complete this pre-registration form for your selected course. Your place and delivery arrangements are confirmed only after confirmation from
            Learning Connect.
          </p>
          <div className="mt-8">
            <SspForm />
          </div>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-36 lg:self-start">
          <div className="border border-line bg-white p-6">
            <h2 className="font-semibold text-navy">Before you start</h2>
            <ul className="mt-3 space-y-2.5 text-sm text-ink/70">
              <li>Your National Insurance Number and CSCS Registration Number</li>
              <li>A photo or PDF of your photographic ID (up to 2 MB)</li>
              <li>For a refresher: your existing SSSTS or SMSTS certificate</li>
              <li>About 10 minutes. No account or sign in needed.</li>
            </ul>
          </div>
          <div className="border border-line bg-white p-6">
            <h2 className="font-semibold text-navy">What happens next</h2>
            <ol className="mt-3 space-y-3 text-sm text-ink/70">
              <li><b className="text-navy">1.</b> You get a reference straight away.</li>
              <li><b className="text-navy">2.</b> Learning Connect reviews your registration.</li>
              <li><b className="text-navy">3.</b> We contact you to confirm your place and delivery arrangements.</li>
            </ol>
          </div>
          <div className="border border-line bg-white p-6 text-sm">
            <h2 className="font-semibold text-navy">Questions?</h2>
            <p className="mt-2 text-ink/70">
              Call <a href={`tel:${s.phone1.replace(/\s/g, "")}`} className="link">{s.phone1}</a> ({s.hours}).
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
