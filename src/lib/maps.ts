/**
 * Deep links into map apps for a place. Plain links the guest taps; nothing is
 * fetched from these services by the app itself.
 */
export type MapPlace = {
  name: string;
  address: string | null;
  lat?: number | null;
  lng?: number | null;
  /** A link the couple pasted (e.g. a Google Maps share link); wins when set. */
  mapUrl?: string | null;
};

const query = (p: MapPlace) => [p.name, p.address].filter(Boolean).join(", ");

const coords = (p: MapPlace) =>
  p.lat != null && p.lng != null ? `${p.lat},${p.lng}` : null;

export const googleMapsHref = (p: MapPlace) =>
  p.mapUrl ||
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    coords(p) ?? query(p),
  )}`;

export const googleDirectionsHref = (p: MapPlace) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    coords(p) ?? query(p),
  )}`;

export function appleMapsHref(p: MapPlace) {
  const params = new URLSearchParams({ q: query(p) });
  const ll = coords(p);
  if (ll) params.set("ll", ll);
  else if (p.address) params.set("address", p.address);
  return `https://maps.apple.com/?${params}`;
}
