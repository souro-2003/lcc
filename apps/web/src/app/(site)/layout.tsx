import Link from "next/link";
import { cached } from "@/lib/api";
import { getSite, SITE_URL } from "@/lib/settings";
import type { Course, CscsCard } from "@/lib/types";
import { buildMenu } from "@/lib/menu";
import SearchToggle from "@/components/SearchToggle";
import JsonLd from "@/components/JsonLd";
import MobileMenu from "@/components/MobileMenu";
import MainNav from "@/components/MainNav";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import { gbp, savingPence } from "@/lib/pricing";
import OffersStrip, { type Offer } from "@/components/OffersStrip";
import RevealOnScroll from "@/components/RevealOnScroll";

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
    ...(promo ? [{ key: "promo", tag: "Code", text: `${saving} any course with code ${promo.code}`, href: "/courses", cta: "View courses" }] : []),
    ...courses
      .filter((c) => savingPence(c) > 0)
      .map((c) => ({
        key: c.slug,
        tag: `Save ${gbp(savingPence(c))}`,
        text: `${c.title}: now ${gbp(c.pricePence)}, was ${gbp(c.wasPricePence ?? 0)}`,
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
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": ["EducationalOrganization", "LocalBusiness"],
          name: settings.siteName,
          url: SITE_URL,
          logo: `${SITE_URL}/lcc_logo.png`,
          image: `${SITE_URL}/images/hero.jpg`,
          telephone: settings.phone1,
          ...(settings.email ? { email: settings.email } : {}),
          address: { "@type": "PostalAddress", streetAddress: settings.address, addressLocality: "Southall", addressRegion: "London", addressCountry: "GB" },
          areaServed: ["London", "United Kingdom"],
          priceRange: "££",
        }}
      />
      {/* One slim top line: address on the left, hours and phone on the right */}
      <div className="hidden border-b border-line bg-[#f5f8fa] md:block">
        <div className="wrap flex min-h-[38px] items-center justify-between gap-6 py-1.5 text-[13px] font-medium text-ink/70">
          <Link href="/contact" className="flex min-w-0 items-center gap-2 truncate hover:text-brand">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-teal" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" strokeLinejoin="round" /><circle cx="12" cy="9.5" r="2.5" /></svg>
            {settings.address}
          </Link>
          <div className="flex shrink-0 items-center gap-6">
            <span className="flex items-center gap-2">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-teal" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" strokeLinecap="round" /></svg>
              {settings.hours}
            </span>
            {settings.phone1 ? (
              <a href={tel(settings.phone1)} className="flex items-center gap-2 font-semibold text-navy hover:text-brand">
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-teal" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" strokeLinejoin="round" /></svg>
                {settings.phone1}
              </a>
            ) : null}
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="wrap relative flex h-[76px] items-stretch gap-4">
          <Link href="/" aria-label={`${settings.siteName} home`} className="flex shrink-0 items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/lcc_logo.png" alt={settings.siteName} className="h-12 w-auto bg-navy px-3 py-2 sm:h-[52px]" />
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

      <OffersStrip offers={offers} />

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


      <footer className="border-t-4 border-teal bg-bar text-white/80">
        <div className="wrap grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/lcc_logo.png" alt={settings.siteName} className="h-14 w-auto" />
            <p className="mt-4 text-lg font-semibold text-white">{settings.siteName}</p>
            <p className="mt-3 text-sm">{settings.address}</p>
          </div>
          <div className="text-sm">
            <p className="font-semibold text-white">Contact</p>
            <ul className="mt-3 space-y-1">
              {settings.phone1 ? <li><a href={tel(settings.phone1)} className="hover:text-white">{settings.phone1}</a></li> : null}
              {settings.phone2 ? <li><a href={tel(settings.phone2)} className="hover:text-white">{settings.phone2}</a></li> : null}
              {wa ? <li><a href={wa} target="_blank" rel="noreferrer" className="hover:text-white">WhatsApp us</a></li> : null}
              {settings.email ? <li><a href={`mailto:${settings.email}`} className="hover:text-white">{settings.email}</a></li> : null}
              <li>{settings.hours}</li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="font-semibold text-white">Popular courses</p>
            <ul className="mt-3 space-y-1">
              {courses.slice(0, 7).map((c) => (
                <li key={c.id}><Link href={`/book/${c.slug}`} className="hover:text-white">{c.title}</Link></li>
              ))}
            </ul>
          </div>
          <div className="text-sm">
            <p className="font-semibold text-white">Information</p>
            <ul className="mt-3 space-y-1">
              <li><Link href="/about" className="hover:text-white">About us</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact us</Link></li>
              <li><Link href="/faqs" className="hover:text-white">Questions and answers</Link></li>
              <li><Link href="/courses" className="hover:text-white">All courses</Link></li>
              <li><Link href="/cscs-cards" className="hover:text-white">CSCS card types</Link></li>
              {pages.map((p) => (
                <li key={p.id}><Link href={`/policies/${p.slug}`} className="hover:text-white">{p.title}</Link></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="wrap py-5 text-center text-xs text-white/70">
            <p>{settings.companyLine}</p>
            <p className="mt-1">Copyright {new Date().getFullYear()} {settings.siteName}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
