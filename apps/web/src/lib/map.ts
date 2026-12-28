// The map and links go to the exact spot of the Learning Connect Construction listing (its map position),
// never to a text search: Google search mixes it up with the "Learning Connect" listing in the same building.
export function streetQuery(address: string) {
  const parts = address.split(",").map((p) => p.trim()).filter(Boolean);
  const start = parts.findIndex((p) => /^\d/.test(p));
  return (start > 0 ? parts.slice(start) : parts).join(", ");
}

const point = (lat?: string, lng?: string) => {
  const a = parseFloat(lat ?? "");
  const b = parseFloat(lng ?? "");
  return Number.isFinite(a) && Number.isFinite(b) ? `${a},${b}` : "";
};

// The red pin sits on the listing's exact position and is labelled with the business name
export const mapEmbed = (address: string, lat?: string, lng?: string, zoom = 17, name = "Learning Connect Construction") => {
  const at = point(lat, lng);
  const q = at ? `${at} (${name})` : streetQuery(address);
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=${zoom}&hl=en&output=embed`;
};

// Google's own code for the Learning Connect Construction listing (1,425 reviews). Putting it in the
// directions link makes Google route to this exact listing, not the "Learning Connect" one next door.
export const LISTING_FTID = "0x48760ddefa9fbddd:0x26115415c9b4142e";

// The same listing as a Google place ID (worked out from the code above). Google's official directions
// link with destination_place_id opens the route to this listing and shows its name and reviews.
export const LISTING_PLACE_ID = "ChIJ3b2f-t4NdkgRLhS0yRVUESY";

// Get directions opens the Learning Connect Construction listing on Google Maps (its Directions
// button then routes there). The cid is the listing's own number, so it can never open the other listing.
export const LISTING_URL = "https://www.google.com/maps?cid=2743066100600411182";

export const directionsUrl = (_address?: string, _lat?: string, _lng?: string, _placeId?: string) => LISTING_URL;

// Opens the listing itself (name, reviews, photos, opening hours)
export const listingUrl = (placeId?: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Learning Connect Construction")}&query_place_id=${encodeURIComponent(placeId || LISTING_PLACE_ID)}`;
