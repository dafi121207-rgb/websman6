function envNumber(value: string | undefined, fallback: number): number {
  if (value == null || value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const FIELD_LAT = envNumber(process.env.NEXT_PUBLIC_FIELD_LAT, -7.2278);
export const FIELD_LNG = envNumber(process.env.NEXT_PUBLIC_FIELD_LNG, 107.9087);
const ENV_RADIUS = envNumber(process.env.NEXT_PUBLIC_FIELD_RADIUS, 100);
export const FIELD_RADIUS = ENV_RADIUS > 0 ? ENV_RADIUS : 100;

export function isValidLatitude(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isValidLongitude(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= -180 && value <= 180;
}

export function validRadius(value: unknown, fallback = FIELD_RADIUS): number {
  const parsed = typeof value === "number" ? value : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** Haversine distance in meters. Invalid coordinates never count as within range. */
export function distanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  if (
    !isValidLatitude(lat1) ||
    !isValidLongitude(lng1) ||
    !isValidLatitude(lat2) ||
    !isValidLongitude(lng2)
  ) {
    return Number.POSITIVE_INFINITY;
  }
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
