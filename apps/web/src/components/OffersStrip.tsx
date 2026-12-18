import Link from "next/link";

export type Offer = { key: string; tag: string; text: string; href: string; cta: string };

// Offers strip between the header and the page: the coupon and every discounted course.
// It scrolls slowly, stops when the mouse is over it, and stays still for people who turn motion off.
export default function OffersStrip({ offers }: { offers: Offer[] }) {
  if (!offers.length) return null;
  // Repeat short lists so the moving row is always wider than the screen
  const row = offers.length < 4 ? [...offers, ...offers, ...offers] : offers;

  const item = (o: Offer, n: number, hidden: boolean) => (
    <Link
      key={o.key + n + (hidden ? "h" : "")}
      href={o.href}
      tabIndex={hidden ? -1 : undefined}
      aria-hidden={hidden || undefined}
      className="group flex shrink-0 items-center gap-3 px-6 text-sm text-ink/80"
    >
      <span className="bg-error px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white">{o.tag}</span>
      <span className="font-medium">{o.text}</span>
      <span className="font-semibold text-brand group-hover:underline">{o.cta}</span>
      <span className="ml-3 h-1.5 w-1.5 bg-teal" aria-hidden="true" />
    </Link>
  );

  return (
    <section aria-label="Current offers" className="offers relative border-b border-line bg-gradient-to-r from-brand/[0.06] via-white to-teal/[0.12]">
      <div className="flex h-11 items-stretch">
        <p className="relative z-10 flex shrink-0 items-center gap-2 bg-brand/10 px-4 text-sm font-semibold text-brand sm:px-6">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M20 12l-8 8-9-9V3h8z" strokeLinejoin="round" /><circle cx="7.5" cy="7.5" r="1.5" /></svg>
          Offers
        </p>
        <div className="offers-mask relative flex-1 overflow-hidden">
          <div className="offers-track flex h-full w-max items-center">
            <div className="flex items-center">{row.map((o, n) => item(o, n, false))}</div>
            <div className="flex items-center" aria-hidden="true">{row.map((o, n) => item(o, n, true))}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
