// Distancias reales a partir de coordenadas (latitud/longitud).
//
// Mientras el mapa siga siendo la ilustración del centro de Cochabamba (Fase 3
// lo cambia por uno real), los puntos guardados como `pin` (% del dibujo) se
// convierten a coordenadas con el mismo recuadro que usa el cliente. Cuando un
// negocio o dirección tenga `geo` real, se usa eso.
const MAP_BOUNDS = {
  north: -17.387,
  south: -17.4,
  west: -66.165,
  east: -66.149,
};

export type LatLng = { lat: number; lng: number };

const isNum = (value: unknown) => typeof value === 'number' && Number.isFinite(value);

export function coordsFromPin(pin: unknown): LatLng | null {
  if (!Array.isArray(pin) || pin.length < 2) return null;
  const [x, y] = pin.map(Number);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return {
    lat: MAP_BOUNDS.north - (y / 100) * (MAP_BOUNDS.north - MAP_BOUNDS.south),
    lng: MAP_BOUNDS.west + (x / 100) * (MAP_BOUNDS.east - MAP_BOUNDS.west),
  };
}

export function geoOf(doc: any): LatLng | null {
  const geo = doc?.geo;
  if (geo && isNum(geo.lat) && isNum(geo.lng)) return { lat: geo.lat, lng: geo.lng };
  return coordsFromPin(doc?.pin);
}

/** Valida unas coordenadas que llegan del cliente; undefined si no sirven. */
export function cleanGeo(value: any): LatLng | undefined {
  const lat = Number(value?.lat);
  const lng = Number(value?.lng);
  if (value == null || !Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return undefined;
  return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
}

/** Lee ?lat=&lng= de la consulta; null si faltan o no son válidos. */
export function originFrom(query: any): LatLng | null {
  const lat = Number(query?.lat);
  const lng = Number(query?.lng);
  if (query?.lat === undefined || query?.lng === undefined) return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

export function haversineKm(a: LatLng, b: LatLng) {
  const R = 6371;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Distancia en km con un decimal, o null si no se conoce el origen. */
export function distanceTo(doc: any, origin: LatLng | null): number | null {
  if (!origin) return null;
  const place = geoOf(doc);
  if (!place) return null;
  return Math.round(haversineKm(origin, place) * 10) / 10;
}

/** JSON del negocio con `distanceKm` calculado (null si no se sabe). */
export function businessJSON(business: any, origin: LatLng | null) {
  const json = typeof business?.toJSON === 'function' ? business.toJSON() : { ...business };
  json.distanceKm = distanceTo(business, origin);
  return json;
}

/** Orden "más cercano": las distancias conocidas primero, luego por nombre. */
export function byDistance(a: any, b: any) {
  const da = a.distanceKm;
  const db = b.distanceKm;
  if (da == null && db == null) return String(a.name).localeCompare(String(b.name), 'es');
  if (da == null) return 1;
  if (db == null) return -1;
  return da - db;
}
