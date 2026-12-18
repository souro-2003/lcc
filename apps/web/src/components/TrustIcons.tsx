// "Why book with us" points as centred columns with two tone line icons.
// The icon is chosen from words in each title, so new points added in admin still get a fitting icon.

type Icon = { main: React.ReactNode; accent: React.ReactNode };

const ICONS: { match: RegExp; icon: Icon }[] = [
  {
    // Approved centre, certificate, accredited
    match: /approv|accredit|certif|citb|standard/i,
    icon: {
      main: <path d="M24 5l14 5v10c0 9.5-6 16.5-14 20-8-3.5-14-10.5-14-20V10z" />,
      accent: <path d="M18 22.5l4.5 4.5 8-9" />,
    },
  },
  {
    // No account, short form
    match: /account|form|sign|login|password/i,
    icon: {
      main: (<><rect x="9" y="6" width="24" height="34" /><path d="M15 15h12M15 21h12M15 27h7" /></>),
      accent: (<><circle cx="35" cy="34" r="6.5" /><path d="M32.5 34l2 2 3.5-4" /></>),
    },
  },
  {
    // Pay, deposit, price
    match: /pay|deposit|price|cost|£/i,
    icon: {
      main: (<><rect x="5" y="12" width="38" height="25" /><path d="M5 19h38" /></>),
      accent: <path d="M11 29h8M25 29h4" />,
    },
  },
  {
    // Learn your way: classroom, online, self paced
    match: /learn|online|classroom|course|suits/i,
    icon: {
      main: (<><rect x="8" y="9" width="32" height="21" /><path d="M4 36h40" /></>),
      accent: <path d="M21 15v9l7-4.5z" />,
    },
  },
  {
    // Time, same day, quick
    match: /time|day|quick|fast|today/i,
    icon: { main: <circle cx="24" cy="24" r="18" />, accent: <path d="M24 14v10l7 4" /> },
  },
  {
    // Help, support, call
    match: /help|support|call|team|advice/i,
    icon: {
      main: <path d="M10 28v-5a14 14 0 0 1 28 0v5M10 26h5v10h-5zM33 26h5v10h-5z" />,
      accent: <path d="M38 36c0 4-4 6-9 6" />,
    },
  },
  {
    // Location, centre, London
    match: /centre|london|southall|location|near/i,
    icon: { main: <path d="M24 43s-13-11.5-13-22a13 13 0 0 1 26 0c0 10.5-13 22-13 22z" />, accent: <circle cx="24" cy="21" r="4.5" /> },
  },
];

const FALLBACK: Icon = {
  main: <path d="M24 6l5.5 11.5 12.5 1.8-9 8.8 2.1 12.5L24 34.6l-11.1 6 2.1-12.5-9-8.8 12.5-1.8z" />,
  accent: <circle cx="24" cy="24" r="3" />,
};

export default function TrustIcons({ points }: { points: { title: string; text: string }[] }) {
  if (!points.length) return null;
  const cols = points.length >= 5 ? "lg:grid-cols-5" : points.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3";
  return (
    <section aria-label="Why book with us" className="border-b border-line bg-[#f7f9fb]">
      <ul className={`wrap grid grid-cols-2 gap-x-5 gap-y-10 py-12 sm:gap-x-8 sm:gap-y-12 sm:py-14 ${cols}`}>
        {points.map((p, i) => {
          const icon = ICONS.find((x) => x.match.test(p.title))?.icon ?? FALLBACK;
          return (
            <li key={p.title + i} data-reveal className="group flex flex-col items-center px-2 text-center">
              <svg
                viewBox="0 0 48 48"
                className="h-16 w-16 transition-transform duration-300 group-hover:-translate-y-1"
                fill="none"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <g stroke="#0065bd">{icon.main}</g>
                <g stroke="#5f8c92" strokeWidth="3">{icon.accent}</g>
              </svg>
              <h3 className="mt-5 text-base font-semibold text-navy sm:mt-6 sm:text-lg">{p.title}</h3>
              <p className="mt-2 max-w-[300px] text-sm leading-relaxed text-ink/70 sm:text-[15px]">{p.text}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
