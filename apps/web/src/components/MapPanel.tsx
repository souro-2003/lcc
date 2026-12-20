// Google map of the training centre (street address only, so one pin), with our name and Google stars on top
// and buttons for directions and the Google listing.
import GoogleRating from "@/components/GoogleRating";
import { directionsUrl, mapEmbed } from "@/lib/map";

type Rating = { rating: string; reviews: string; url: string };

export default function MapPanel({ address, placeId, name, lat, lng, rating }: { address: string; placeId?: string; name: string; lat?: string; lng?: string; rating: Rating }) {
  return (
    <div className="flex h-full min-h-[380px] flex-col">
      <div className="relative flex-1" style={{ minHeight: 320 }}>
        <iframe title={`Map of ${name}`} src={mapEmbed(address, lat, lng, 18, name)} className="absolute inset-0 h-full w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        <div className="absolute left-3 top-3 max-w-[calc(100%-24px)] bg-white px-4 py-3 shadow-[0_10px_30px_rgba(25,61,104,0.18)]">
          <p className="font-semibold text-navy">{name}</p>
          <div className="mt-1"><GoogleRating {...rating} size="sm" /></div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white px-4 py-3">
        <p className="text-sm text-ink/70">{address}</p>
        <div className="flex gap-2">
          <a href={directionsUrl(address, lat, lng, placeId)} target="_blank" rel="noreferrer" className="btn btn-sm">Get directions</a>
          <a href={rating.url} target="_blank" rel="noreferrer" className="btn-outline btn-sm">Open in Google Maps</a>
        </div>
      </div>
    </div>
  );
}
