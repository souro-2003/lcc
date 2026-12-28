import type { Metadata } from "next";
import Link from "next/link";
import { cached } from "@/lib/api";
import { getSite, SITE_URL } from "@/lib/settings";
import type { Course, CscsCard } from "@/lib/types";
import { buildMenu } from "@/lib/menu";
import SearchToggle from "@/components/SearchToggle";
import JsonLd from "@/components/JsonLd";
import { businessSchema } from "@/lib/seo";
import MobileMenu from "@/components/MobileMenu";
import MainNav from "@/components/MainNav";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import { gbp, savingPence } from "@/lib/pricing";
import OffersStrip, { type Offer } from "@/components/OffersStrip";
import RevealOnScroll from "@/components/RevealOnScroll";
import StickyTop from "@/components/StickyTop";
import GoogleRating from "@/components/GoogleRating";

// Search Console and Bing verification codes, set in Admin, Home page and contact
export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSite();
  const other: Record<string, string> = {};
  if (settings.bingVerification) other["msvalidate.01"] = settings.bingVerification;
  return {
    verification: {
      ...(settings.googleVerification ? { google: settings.googleVerification } : {}),
      ...(Object.keys(other).length ? { other } : {}),
    },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [site, courses, cards] = await Promise.all([
    getSite(),
    cached<Course[]>("/public/courses", []),
    cached<CscsCard[]>("/public/cards", []),
  ]);
  const settings = site.settings;
  const pages = site.pages.filter((p) => p.showInFooter);
  const menu = buildMenu(courses, cards, site.pages);
  const tel = (n: string) => `tel:${n.replace(/\s/g, "")}`;
  const wa = settings.whatsapp ? `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}` : "";
  const bookLink = { label: "Apply CSCS Card", href: "/cscs-cards" };

  const promo = site.promo;
  const saving = promo ? (promo.type === "PERCENT" ? `${promo.value}% off` : `${gbp(promo.value)} off`) : "";

  // Offers strip: the coupon, every course with a "was" price, and the admin notice
  const offers: Offer[] = [
    ...(promo ? [{ key: "promo", tag: `${saving}`, text: "any course with code", code: promo.code, href: "/courses", cta: "View courses" }] : []),
    ...courses
      .filter((c) => savingPence(c) > 0)
      .map((c) => ({
        key: c.slug,
        tag: `Save ${gbp(savingPence(c))}`,
        text: `${c.title}: now ${gbp(c.pricePence)} instead of ${gbp(c.wasPricePence ?? 0)}`,
        href: `/book/${c.slug}`,
        cta: "Book now",
      })),
    ...(settings.announcement ? [{ key: "note", tag: "News", text: settings.announcement, href: "/courses", cta: "See courses" }] : []),
  ];

  return (
    <div className="flex min-h-screen flex-col pb-16 lg:pb-0">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-white focus:p-3 focus:text-navy">
        Skip to main content
      </a>
      <JsonLd data={businessSchema(settings, courses)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          "@id": `${SITE_URL}/#website`,
          name: settings.siteName,
          url: SITE_URL,
          inLanguage: "en-GB",
          publisher: { "@id": `${SITE_URL}/#organization` },
        }}
      />
      <StickyTop
        strip={offers.length ? <OffersStrip offers={offers} /> : null}
        header={
      <header className="border-b border-brand/15">
        <div className="wrap relative flex h-[76px] items-stretch gap-4">
          <Link href="/" aria-label={`${settings.siteName} home`} className="flex shrink-0 items-center outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/lcc_logo.png" alt={settings.siteName} className="h-11 w-auto sm:h-[50px]" />
          </Link>
          <MainNav groups={menu} />
          <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2.5 pl-2">
            <SearchToggle />
            {wa ? (
              <a
                href={wa}
                target="_blank"
                rel="noreferrer"
                aria-label="Chat with us on WhatsApp"
                title="Chat with us on WhatsApp"
                className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#25d366] text-white transition-opacity hover:opacity-90"
              >
                <WhatsAppIcon className="h-6 w-6" />
              </a>
            ) : null}
            <Link href={bookLink.href} className="btn btn-sm hidden min-h-[44px] shrink-0 whitespace-nowrap sm:inline-flex">{bookLink.label}</Link>
            <MobileMenu groups={menu} />
          </div>
        </div>
      </header>
        }
      />

      <main id="main" className="flex-1">{children}</main>
      <RevealOnScroll />

      {/* Phones: always one tap from calling or booking */}
      <div className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-line bg-white text-sm font-semibold lg:hidden">
        <a href={tel(settings.phone1)} className="flex flex-col items-center gap-1 py-2.5 text-navy">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" strokeLinejoin="round" /></svg>
          Call
        </a>
        {wa ? (
          <a href={wa} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 border-x border-line py-2.5 text-navy">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20zm4.4-5.9c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11 11 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3z" /></svg>
            WhatsApp
          </a>
        ) : <span className="border-x border-line" />}
        <a href={bookLink.href} className="flex flex-col items-center justify-center gap-1 bg-action py-2.5 text-white">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12l5 5L20 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {bookLink.label}
        </a>
      </div>


      <footer className="border-t border-line bg-gradient-to-b from-[#f3f7fb] to-[#e9f0f6] text-ink/75">
        {/* Call to action band */}
        <div className="border-b border-line bg-white/60">
          <div className="wrap flex flex-wrap items-center justify-between gap-5 py-8">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal">CITB Site Safety Plus</p>
              <p className="mt-1 text-xl font-semibold text-navy sm:text-2xl">Pre-register for SMSTS, SSSTS and more</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/ssp-registration" className="btn">SSP Registration</Link>
              {settings.phone1 ? <a href={tel(settings.phone1)} className="btn-outline bg-white">Call {settings.phone1}</a> : null}
            </div>
          </div>
        </div>

        <div className="wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/lcc_logo.png" alt={settings.siteName} className="h-14 w-auto" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed">
              CSCS cards, CITB site safety courses, the CITB HS&amp;E test, NVQs and first aid. Classroom in Southall or live online.
            </p>
            <p className="mt-4 flex max-w-sm gap-2 text-sm">
              <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-teal" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" strokeLinejoin="round" /><circle cx="12" cy="9.5" r="2.5" /></svg>
              <span>{settings.address}</span>
            </p>
            <div className="mt-5">
              <GoogleRating rating={settings.googleRating} reviews={settings.googleReviews} url={settings.googleReviewsUrl} size="sm" />
            </div>
          </div>

          <nav aria-label="Popular courses" className="text-sm">
            <p className="text-sm font-semibold uppercase tracking-wider text-navy">Popular courses</p>
            <ul className="mt-4 space-y-2.5">
              {courses.slice(0, 6).map((c) => (
                <li key={c.id}><Link href={`/book/${c.slug}`} className="transition-colors hover:text-brand">{c.title.replace(/\s*\(.*\)$/, "")}</Link></li>
              ))}
              <li><Link href="/courses" className="font-semibold text-brand hover:underline">All courses</Link></li>
            </ul>
          </nav>

          <nav aria-label="Help" className="text-sm">
            <p className="text-sm font-semibold uppercase tracking-wider text-navy">Help</p>
            <ul className="mt-4 space-y-2.5">
              <li><Link href="/ssp-registration" className="font-semibold text-navy transition-colors hover:text-brand">SSP Registration</Link></li>
              <li><Link href="/cscs-cards" className="transition-colors hover:text-brand">CSCS card types</Link></li>
              <li><Link href="/about" className="transition-colors hover:text-brand">About us</Link></li>
              <li><Link href="/faqs" className="transition-colors hover:text-brand">Questions and answers</Link></li>
              <li><Link href="/contact" className="transition-colors hover:text-brand">Contact us</Link></li>
            </ul>
          </nav>

          <div className="text-sm">
            <p className="text-sm font-semibold uppercase tracking-wider text-navy">Contact</p>
            <ul className="mt-4 space-y-2.5">
              {[settings.phone1, settings.phone2].filter(Boolean).map((n) => (
                <li key={n}>
                  <a href={tel(n)} className="inline-flex items-center gap-2 font-semibold text-navy transition-colors hover:text-brand">
                    <svg viewBox="0 0 24 24" className="h-4 w-4 text-teal" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" strokeLinejoin="round" /></svg>
                    {n}
                  </a>
                </li>
              ))}
              {wa ? (
                <li>
                  <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 transition-colors hover:text-brand">
                    <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#25d366]" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z" /></svg>
                    WhatsApp us
                  </a>
                </li>
              ) : null}
              {settings.email ? <li><a href={`mailto:${settings.email}`} className="transition-colors hover:text-brand">{settings.email}</a></li> : null}
              <li className="inline-flex items-center gap-2">
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-teal" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" strokeLinecap="round" /></svg>
                {settings.hours}
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-line bg-white">
          <div className="wrap flex flex-col gap-3 py-5 text-xs text-ink/60 md:flex-row md:items-center md:justify-between">
            <p>{settings.companyLine}. Copyright {new Date().getFullYear()} {settings.siteName}.</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {pages.map((p) => (
                <li key={p.id}><Link href={`/policies/${p.slug}`} className="transition-colors hover:text-brand">{p.title}</Link></li>
              ))}
              <li><a href="/admin" rel="nofollow" className="transition-colors hover:text-brand">Admin login</a></li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
