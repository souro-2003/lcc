// Google map of the training centre, shown straight away (it loads when it scrolls into view),
// with buttons for directions and the full Google Maps page.
import GoogleRating from "@/components/GoogleRating";

type Rating = { rating: string; reviews: string; url: string };

// Searching for the business name makes Google show the listing itself: name, stars and reviews
export default function MapPanel({ address, mapAddress, rating }: { address: string; mapAddress?: string; rating?: Rating }) {
  const q = encodeURIComponent(mapAddress || address);
  return (
    <div className="flex h-full min-h-[360px] flex-col">
      <iframe
        title={`Map: ${address}`}
        src={`https://maps.google.com/maps?q=${q}&z=17&hl=en&output=embed`}
        className="w-full flex-1 border-0"
        style={{ minHeight: 300 }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white px-4 py-3">
        {rating ? <GoogleRating {...rating} size="sm" /> : <p className="text-sm text-ink/80">{address}</p>}
        <div className="flex gap-2">
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noreferrer" className="btn btn-sm">Get directions</a>
          <a href={rating?.url || `https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">Open in Google Maps</a>
        </div>
      </div>
    </div>
  );
}
