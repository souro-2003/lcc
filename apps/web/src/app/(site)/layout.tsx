import Link from "next/link";
import { getSite, parseLinks } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  const settings = site.settings;
  const pages = site.pages.filter((p) => p.showInFooter);
  const nav = parseLinks(settings.navLinks);
  const tel = (n: string) => `tel:${n.replace(/\s/g, "")}`;

  return (
    <div className="flex min-h-screen flex-col">
      {settings.announcement ? (
        <div className="bg-navy px-4 py-2 text-center text-sm text-white">{settings.announcement}</div>
      ) : null}
      <div className="bg-brand text-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2 text-sm">
          <span className="flex flex-wrap items-center gap-x-4 font-medium">
            <span>Toll Free</span>
            {settings.phone1 ? <a href={tel(settings.phone1)}>{settings.phone1}</a> : null}
            {settings.phone2 ? <a href={tel(settings.phone2)}>{settings.phone2}</a> : null}
          </span>
          <form action="/courses" className="flex items-center">
            <input
              name="q"
              aria-label="Search courses"
              placeholder="Search here..."
              className="w-44 rounded-l-full border border-white/40 bg-brand-dark/40 px-4 py-1.5 text-sm text-white outline-none placeholder:text-pink-100 focus:border-white"
            />
            <button className="rounded-r-full border border-l-0 border-white/40 bg-navy px-4 py-1.5 text-sm font-semibold">Search</button>
          </form>
        </div>
      </div>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-3">
          <Link href="/" prefetch className="leading-tight">
            <span className="block text-lg font-extrabold text-navy">
              Learning <span className="text-brand">Connect</span>
            </span>
            <span className="block text-xs font-medium uppercase tracking-widest text-slate-500">Construction</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-navy">
            {nav.map((l, i) =>
              i === nav.length - 1 ? (
                <Link key={l.href + l.label} href={l.href} className="btn btn-sm uppercase">{l.label}</Link>
              ) : (
                <Link key={l.href + l.label} href={l.href} className="uppercase hover:text-brand">{l.label}</Link>
              )
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-16 bg-navy text-slate-300">
        <div className="wrap grid gap-8 py-12 md:grid-cols-3">
          <div>
            <p className="text-lg font-bold text-white">{settings.siteName}</p>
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
          <div className="wrap py-5 text-center text-xs text-slate-400">
            <p>{settings.companyLine}</p>
            <p className="mt-1">Copyright {new Date().getFullYear()} {settings.siteName}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
