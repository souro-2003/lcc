// Map of the training centre with only our listing on it, plus buttons for directions and the Google listing.
import GoogleRating from "@/components/GoogleRating";
import CentreMap from "@/components/CentreMap";

type Rating = { rating: string; reviews: string; url: string };

type Props = {
  address: string;
  mapAddress?: string;
  placeId?: string;
  name: string;
  lat: string;
  lng: string;
  rating: Rating;
  /** Show the stars in the bar under the map too */
  ratingBar?: boolean;
};

export default function MapPanel({ address, mapAddress, placeId, name, lat, lng, rating, ratingBar }: Props) {
  const q = encodeURIComponent(mapAddress || address);
  const la = parseFloat(lat);
  const ln = parseFloat(lng);
  const hasPoint = Number.isFinite(la) && Number.isFinite(ln);
  const dest = `https://www.google.com/maps/dir/?api=1&destination=${q}${placeId ? `&destination_place_id=${encodeURIComponent(placeId)}` : ""}`;

  return (
    <div className="flex h-full min-h-[360px] flex-col">
      <div className="flex-1" style={{ minHeight: 300 }}>
        {hasPoint ? (
          <CentreMap lat={la} lng={ln} name={name} address={address} rating={rating.rating} reviews={rating.reviews} url={rating.url} />
        ) : (
          <iframe
            title={`Map: ${address}`}
            src={`https://maps.google.com/maps?q=${q}&z=17&hl=en&output=embed`}
            className="h-full w-full border-0"
            style={{ minHeight: 300 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white px-4 py-3">
        {ratingBar ? <GoogleRating {...rating} size="sm" /> : <p className="text-sm text-ink/80">{address}</p>}
        <div className="flex gap-2">
          <a href={dest} target="_blank" rel="noreferrer" className="btn btn-sm">Get directions</a>
          <a href={rating.url || `https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">Open in Google Maps</a>
        </div>
      </div>
    </div>
  );
}
