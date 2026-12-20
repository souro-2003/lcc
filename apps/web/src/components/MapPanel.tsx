// Google map of the training centre, shown straight away (it loads when it scrolls into view),
// with buttons for directions and the full Google Maps page.
import GoogleRating from "@/components/GoogleRating";

type Rating = { rating: string; reviews: string; url: string };

// Searching for the business name makes Google show the listing itself: name, stars and reviews
export default function MapPanel({ address, mapAddress, placeId, rating }: { address: string; mapAddress?: string; placeId?: string; rating?: Rating }) {
  const q = encodeURIComponent(mapAddress || address);
  // With the Google listing ID and an embed key, the map shows only that one listing with its name, stars and reviews
  const embedKey = process.env.GOOGLE_MAPS_EMBED_KEY;
  const src =
    embedKey && placeId
      ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(embedKey)}&q=place_id:${encodeURIComponent(placeId)}&zoom=17&language=en`
      : `https://maps.google.com/maps?q=${q}&z=17&hl=en&output=embed`;
  return (
    <div className="flex h-full min-h-[360px] flex-col">
      <iframe
        title={`Map: ${address}`}
        src={src}
        className="w-full flex-1 border-0"
        style={{ minHeight: 300 }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white px-4 py-3">
        {rating ? <GoogleRating {...rating} size="sm" /> : <p className="text-sm text-ink/80">{address}</p>}
        <div className="flex gap-2">
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${q}${placeId ? `&destination_place_id=${encodeURIComponent(placeId)}` : ""}`} target="_blank" rel="noreferrer" className="btn btn-sm">Get directions</a>
          <a href={rating?.url || `https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">Open in Google Maps</a>
        </div>
      </div>
    </div>
  );
}
