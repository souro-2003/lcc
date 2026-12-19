// Google rating badge: stars, score and number of reviews, linking to the Google listing.
// The numbers are set in Admin, Home page and contact, and hidden when the rating box is empty.
export default function GoogleRating({
  rating,
  reviews,
  url,
  size = "md",
}: {
  rating: string;
  reviews: string;
  url: string;
  size?: "sm" | "md";
}) {
  const score = parseFloat(rating);
  if (!Number.isFinite(score) || score <= 0) return null;
  const count = parseInt(reviews.replace(/\D/g, ""), 10);
  const label = `Rated ${score.toFixed(1)} out of 5${count ? ` from ${count.toLocaleString("en-GB")} Google reviews` : " on Google"}`;
  const big = size === "md";
  const body = (
    <>
      <svg viewBox="0 0 48 48" className={big ? "h-8 w-8 shrink-0" : "h-5 w-5 shrink-0"} aria-hidden="true">
        <path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2.1 5.1-4.4 6.7v5.5h7.1c4.2-3.8 6.6-9.5 6.6-16.2z" />
        <path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7C8.1 41.1 15.5 46 24 46z" />
        <path fill="#FBBC05" d="M11.8 28.3c-.4-1.3-.7-2.8-.7-4.3s.3-3 .7-4.3V14H4.5C3 17 2 20.4 2 24s1 7 2.5 10l7.3-5.7z" />
        <path fill="#EA4335" d="M24 10.7c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.2 29.9 2 24 2 15.5 2 8.1 6.9 4.5 14l7.3 5.7c1.7-5.2 6.5-9 12.2-9z" />
      </svg>
      <span className="flex flex-col leading-tight">
        <span className="flex items-center gap-1.5">
          <b className={big ? "text-xl text-navy" : "text-sm text-navy"}>{score.toFixed(1)}</b>
          <span className="flex" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => {
              const fill = Math.max(0, Math.min(1, score - i));
              return (
                <svg key={i} viewBox="0 0 20 20" className={big ? "h-4 w-4" : "h-3.5 w-3.5"}>
                  <defs>
                    <linearGradient id={`star-${i}-${size}`}>
                      <stop offset={`${fill * 100}%`} stopColor="#FBBC05" />
                      <stop offset={`${fill * 100}%`} stopColor="#d7dde3" />
                    </linearGradient>
                  </defs>
                  <path fill={`url(#star-${i}-${size})`} d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L10 14.8l-5.2 2.8 1-5.8L1.5 7.7l5.9-.8z" />
                </svg>
              );
            })}
          </span>
        </span>
        <span className={big ? "text-sm text-ink/70" : "text-xs text-ink/70"}>
          {count ? `${count.toLocaleString("en-GB")} Google reviews` : "Google reviews"}
        </span>
      </span>
    </>
  );
  const cls = `inline-flex items-center gap-3 border border-line bg-white ${big ? "px-4 py-2.5" : "px-3 py-1.5"} shadow-[0_6px_16px_rgba(25,61,104,0.08)] transition-colors hover:border-brand/40`;
  return url ? (
    <a href={url} target="_blank" rel="noreferrer" className={cls} aria-label={`${label}. Read the reviews on Google`}>
      {body}
    </a>
  ) : (
    <span className={cls} aria-label={label}>{body}</span>
  );
}
