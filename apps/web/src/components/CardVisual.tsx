// A simple drawing of a site card in the card's colour. It is an illustration, not a real card.
function isLight(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}

export default function CardVisual({ colour, label }: { colour: string; label: string }) {
  const text = isLight(colour) ? "#1f1f1f" : "#ffffff";
  return (
    <div
      className="relative w-full overflow-hidden shadow-[0_10px_30px_rgba(25,61,104,0.18)]"
      style={{ backgroundColor: colour, color: text, aspectRatio: "1.586", borderRadius: 14 }}
      role="img"
      aria-label={`${label} card illustration`}
    >
      <div
        className="absolute inset-0"
        style={{ backgroundImage: "linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 45%, rgba(0,0,0,0.12) 100%)" }}
      />
      <div className="absolute right-[6%] top-[14%] h-[52%] w-[26%] overflow-hidden bg-white" style={{ borderRadius: 4 }}>
        <svg viewBox="0 0 40 50" className="h-full w-full" aria-hidden="true">
          <rect width="40" height="50" fill="#bfced6" />
          <circle cx="20" cy="19" r="9" fill="#78a2a7" />
          <path d="M3 50c0-11 8-17 17-17s17 6 17 17z" fill="#193d68" />
        </svg>
      </div>
      <svg viewBox="0 0 24 24" className="absolute right-[36%] top-[22%] h-[22%]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        <path d="M6 8c2 2.5 2 5.5 0 8M11 5c3.500 4.5 3.500 9.5 0 14M16 2.5c5 6.500 5 12.5 0 19" />
      </svg>
      <div className="absolute left-[6%] top-[44%]">
        <p className="text-[11px] font-semibold tracking-wide sm:text-xs">FIRSTNAME SURNAME</p>
        <p className="mt-2 text-[8px] opacity-80">REG No.</p>
        <p className="text-[9px] font-semibold">00000000</p>
      </div>
      <div className="absolute inset-x-[5%] bottom-[7%] flex min-h-[17%] items-center justify-center border-2 border-ink/80 bg-white px-2 text-center text-[10px] font-semibold leading-tight tracking-wide text-ink sm:text-[11px]">
        {label}
      </div>
    </div>
  );
}
