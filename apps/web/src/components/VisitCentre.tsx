import GoogleRating from "@/components/GoogleRating";
import { directionsUrl, mapEmbed } from "@/lib/map";
import type { Settings } from "@/lib/settings";

const tel = (n: string) => `tel:${n.replace(/\s/g, "")}`;

// "Visit our training centre": a full width Google map with a floating card that shows only our centre
export default function VisitCentre({ settings: s, heading = "Visit our training centre" }: { settings: Settings; heading?: string }) {
  const phones = [s.phone1, s.phone2].filter(Boolean);
  return (
    <section className="relative isolate overflow-hidden border-y border-line bg-[#e9eef2]">
      {/* Map: sits to the right on large screens so the pin is not under the card */}
      <div className="h-[320px] w-full lg:absolute lg:inset-0 lg:h-auto">
        <iframe
          title={`Map of ${s.siteName}`}
          src={mapEmbed(s.address, s.geoLat, s.geoLng, 17, s.siteName)}
          className="h-full w-full border-0 lg:absolute lg:left-[22%] lg:top-0 lg:w-[78%]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
        {/* soft fade from the card side into the map */}
        <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[34%] bg-gradient-to-r from-[#e9eef2] via-[#e9eef2]/90 to-transparent lg:block" />
      </div>

      <div className="wrap relative lg:py-16">
        <div className="relative -mt-10 bg-white p-7 shadow-[0_24px_60px_rgba(25,61,104,0.18)] sm:p-9 lg:mt-0 lg:w-[500px]">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">Visit us</p>
          <h2 className="mt-2 text-2xl font-semibold text-navy sm:text-[28px]">{heading}</h2>

          <div className="mt-6 flex gap-3">
            <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" strokeLinejoin="round" />
              <circle cx="12" cy="9.5" r="2.5" />
            </svg>
            <div>
              <p className="font-semibold text-navy">{s.siteName}</p>
              <p className="mt-0.5 text-[15px] leading-relaxed text-ink/70">{s.address}</p>
            </div>
          </div>

          <div className="mt-5">
            <GoogleRating rating={s.googleRating} reviews={s.googleReviews} url={s.googleReviewsUrl} />
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-5 border-t border-line pt-5 text-sm">
            <div>
              <dt className="text-ink/55">Open</dt>
              <dd className="mt-0.5 font-medium text-navy">{s.hours}</dd>
            </div>
            <div>
              <dt className="text-ink/55">Call us</dt>
              <dd className="mt-0.5 font-medium text-navy">
                {phones.map((n, i) => (
                  <a key={n} href={tel(n)} className="block hover:text-brand">{i > 0 ? n : n}</a>
                ))}
              </dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-wrap gap-2.5">
            <a href={directionsUrl(s.address, s.geoLat, s.geoLng, s.googlePlaceId)} target="_blank" rel="noreferrer" className="btn">
              Get directions
            </a>
            {s.phone1 ? <a href={tel(s.phone1)} className="btn-outline">Call now</a> : null}
            {s.whatsapp ? (
              <a href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="btn-outline" aria-label="WhatsApp us">
                WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
