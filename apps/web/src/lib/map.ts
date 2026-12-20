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

export const directionsUrl = (address: string, lat?: string, lng?: string, placeId?: string) => {
  const a = parseFloat(lat ?? "");
  const b = parseFloat(lng ?? "");
  if (Number.isFinite(a) && Number.isFinite(b)) {
    return `https://www.google.com/maps/dir//Learning+Connect+Construction/@${a},${b},17z/data=!4m8!4m7!1m0!1m5!1m1!1s${LISTING_FTID}!2m2!1d${b}!2d${a}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(streetQuery(address))}${placeId ? `&destination_place_id=${encodeURIComponent(placeId)}` : ""}`;
};
