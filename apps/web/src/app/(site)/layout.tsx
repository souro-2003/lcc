import Link from "next/link";
import { getSite, parseLinks } from "@/lib/settings";
import { gbp } from "@/lib/pricing";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  const settings = site.settings;
  const pages = site.pages.filter((p) => p.showInFooter);
  const nav = parseLinks(settings.navLinks);
  const tel = (n: string) => `tel:${n.replace(/\s/g, "")}`;

  const promo = site.promo;
  const saving = promo ? (promo.type === "PERCENT" ? `${promo.value}% off` : `${gbp(promo.value)} off`) : "";

  return (
    <div className="flex min-h-screen flex-col">
      {settings.announcement ? (
        <div className="bg-neutral/40 px-4 py-2 text-center text-sm font-medium text-navy">{settings.announcement}</div>
      ) : null}
      {promo ? (
        <div className="bg-error px-4 py-2 text-center text-sm font-medium text-white">
          Get {saving} with code{" "}
          <span className="ml-1 border border-white/70 px-2.5 py-0.5 font-semibold tracking-wide">{promo.code}</span>
        </div>
      ) : null}
      <div className="bg-bar text-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2 text-sm">
          <span className="flex flex-wrap items-center gap-x-5 font-medium">
            <span className="text-neutral">Toll Free</span>
            {settings.phone1 ? <a href={tel(settings.phone1)} className="hover:underline">{settings.phone1}</a> : null}
            {settings.phone2 ? <a href={tel(settings.phone2)} className="hover:underline">{settings.phone2}</a> : null}
          </span>
          <form action="/courses" className="flex items-center gap-2">
            <input
              name="q"
              aria-label="Search courses"
              placeholder="Search courses"
              className="w-44 border border-white/40 bg-white/10 px-3 py-1.5 text-sm text-white outline-none placeholder:text-white/70 focus:border-white sm:w-56"
            />
            <button className="bg-white px-4 py-1.5 text-sm font-semibold text-navy hover:bg-neutral">Search</button>
          </form>
        </div>
      </div>
      <header className="sticky top-0 z-20 border-b-[3px] border-teal bg-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-4">
          <Link href="/" aria-label={`${settings.siteName} home`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/lcc_logo.png" alt={settings.siteName} className="h-14 w-auto bg-navy px-4 py-2 sm:h-16" />
          </Link>
          <nav className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[15px] font-semibold text-ink">
            {nav.map((l, i) =>
              i === nav.length - 1 ? (
                <Link key={l.href + l.label} href={l.href} className="btn btn-sm">{l.label}</Link>
              ) : (
                <Link key={l.href + l.label} href={l.href} className="hover:text-brand">{l.label}</Link>
              )
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t-4 border-teal bg-bar text-white/80">
        <div className="wrap grid gap-8 py-12 md:grid-cols-3">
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
              {settings.email ? <li><a href={`mailto:${settings.email}`} className="hover:text-white">{settings.email}</a></li> : null}
              <li>{settings.hours}</li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="font-semibold text-white">Information</p>
            <ul className="mt-3 space-y-1">
              <li><Link href="/courses" className="hover:text-white">All courses</Link></li>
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
