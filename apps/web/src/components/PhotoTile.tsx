import Link from "next/link";

export type TileChip = { label: string; href: string };

// Tall photo card. The title sits on the photo; on hover (or keyboard focus) the photo zooms,
// the text and course links slide up and the "View details" button appears.
// Phones and tablets have no hover, so there everything is shown from the start.
export default function PhotoTile({
  title,
  href,
  image,
  text,
  chips,
}: {
  title: string;
  href: string;
  image: string;
  text: string;
  chips: TileChip[];
}) {
  return (
    <article className="tile group relative h-[440px] overflow-hidden bg-navy lg:h-[500px]" data-reveal>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06] group-focus-within:scale-[1.06]"
      />
      <div className="tile-shade absolute inset-0" aria-hidden="true" />
      {/* The whole card opens the section page */}
      <Link href={href} aria-label={`${title}: view details`} className="absolute inset-0 focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-white" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-7 text-white sm:p-9">
        <h3 className="text-3xl font-bold uppercase leading-[1.05] tracking-tight sm:text-4xl">
          {title}
        </h3>
        <div className="tile-reveal">
          <div className="overflow-hidden">
            {text ? <p className="pt-4 text-[17px] leading-relaxed text-white/90">{text}</p> : null}
            {chips.length ? (
              <ul className="pointer-events-auto flex flex-wrap gap-2.5 pt-5">
                {chips.map((c) => (
                  <li key={c.href}>
                    <Link href={c.href} className="block bg-white/95 px-3.5 py-2 text-sm font-semibold text-navy transition-colors hover:bg-brand hover:text-white">
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            <span className="mt-6 inline-flex items-center gap-3 bg-action px-5 py-3 text-[15px] font-semibold text-white">
              View details
              <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
          </div>
        </div>
      </div>
      <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-teal transition-transform duration-500 group-hover:scale-x-100" aria-hidden="true" />
    </article>
  );
}
