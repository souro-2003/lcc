// The map is searched by street address only (no business name), so Google shows one pin
// and does not list other businesses in the same building.
export function streetQuery(address: string) {
  const parts = address.split(",").map((p) => p.trim()).filter(Boolean);
  const start = parts.findIndex((p) => /^\d/.test(p));
  return (start > 0 ? parts.slice(start) : parts).join(", ");
}

export const mapEmbed = (address: string, zoom = 15) =>
  `https://maps.google.com/maps?q=${encodeURIComponent(streetQuery(address))}&z=${zoom}&hl=en&output=embed`;

export const directionsUrl = (address: string, placeId?: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`Learning Connect Construction, ${streetQuery(address)}`)}${placeId ? `&destination_place_id=${encodeURIComponent(placeId)}` : ""}`;
