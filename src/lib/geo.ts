const EARTH_RADIUS_METERS = 6_371_000;

export function isValidCoordinates(
  lat: number | null | undefined,
  lng: number | null | undefined
): boolean {
  if (typeof lat !== "number" || typeof lng !== "number") return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

/**
 * Computes Haversine distance in whole meters between two WGS84 coordinates.
 */
export function calculateDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

/**
 * Formats exact meter distance into an approximate privacy-preserving display string
 * until a verified responder explicitly accepts the assistance request.
 */
export function formatApproxDistance(meters: number): string {
  if (meters < 250) return "< 250 m";
  if (meters < 1000) return `~${Math.ceil(meters / 100) * 100} m`;
  return `~${(meters / 1000).toFixed(1)} km`;
}
