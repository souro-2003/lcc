import Link from "next/link";
import { cached } from "@/lib/api";
import { getSite } from "@/lib/settings";
import type { CscsCard } from "@/lib/types";
import CardVisual from "@/components/CardVisual";
import CardFinder from "@/components/CardFinder";

export const revalidate = 60;

export const metadata = {
  title: "Apply for a CSCS Card in London: All Card Types Explained",
  description: "Green, blue, gold, black, red and white CSCS cards explained: who each card is for, how long it lasts and what you need. Find your card and apply online.",
  alternates: { canonical: "/cscs-cards" },
};

export default async function CscsCardsPage() {
  const [cards, site] = await Promise.all([cached<CscsCard[]>("/public/cards", []), getSite()]);
  const groups = [...new Set(cards.map((c) => c.cardGroup || "CSCS cards"))];

  return (
    <>
      <section className="border-b border-line bg-hero">
        <div className="wrap grid items-center gap-10 py-12 lg:grid-cols-3 lg:py-16">
          <div className="lg:col-span-2">
            <p className="text-sm font-semibold text-brand">Green Card - Blue Card - Gold Card</p>
            <h1 className="accent mt-3 text-4xl font-semibold leading-[1.1] text-navy sm:text-5xl">CSCS card types</h1>
            <p className="mt-5 max-w-3xl text-lg leading-relaxed text-ink/70">{site.settings.cardsIntro}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {groups.map((g) => (
                <a key={g} href={`#${g.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} className="badge hover:bg-neutral">{g}</a>
              ))}
            </div>
          </div>
          {cards.length ? (
            <div className="relative mx-auto hidden h-56 w-full max-w-sm lg:block">
              {cards.filter((c, i, all) => all.findIndex((x) => x.colour === c.colour) === i).slice(0, 3).map((c, i) => (
                <div key={c.id} className="absolute w-64" style={{ left: i * 44, top: i * 30, zIndex: 3 - i }}>
                  <CardVisual colour={c.colour} label={c.bandLabel || c.title} />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {cards.length ? (
        <section id="finder" className="wrap relative z-10 -mt-8 scroll-mt-28">
          <CardFinder cards={cards.map((c) => ({ slug: c.slug, title: c.title, validity: c.validity, colour: c.colour }))} />
        </section>
      ) : null}

      {groups.map((g) => (
        <section key={g} id={g.toLowerCase().replace(/[^a-z0-9]+/g, "-")} className="wrap mt-14 scroll-mt-28">
          <h2 className="accent text-2xl font-semibold text-navy sm:text-3xl">{g}</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {cards.filter((c) => (c.cardGroup || "CSCS cards") === g).map((c) => (
              <article key={c.id} className="card flex flex-col p-0 transition-colors hover:border-brand">
                <div className="bg-neutral/40 p-6">
                  <CardVisual colour={c.colour} label={c.bandLabel || c.title} />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-lg font-semibold text-navy">{c.title}</h3>
                  {c.validity ? <p className="mt-2 text-sm font-semibold text-error">Validity: {c.validity}</p> : null}
                  <p className="mt-3 text-[15px] text-ink/70">{c.summary}</p>
                  <div className="mt-auto grid grid-cols-2 gap-3 pt-6">
                    <Link href={`/cscs-cards/${c.slug}`} className="btn-outline px-3">Know more</Link>
                    <Link href={`/cscs-cards/${c.slug}#apply`} className="btn px-3">Apply now</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}

      {!cards.length ? <p className="wrap card mt-14 text-ink/70">Card types will appear here once they are added in the admin panel.</p> : null}
      <div className="h-16" />
    </>
  );
}
