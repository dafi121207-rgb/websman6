export const ATTENDANCE_MODES = ["GPS", "QR"] as const;
export type AttendanceMode = (typeof ATTENDANCE_MODES)[number];
export const DEFAULT_ATTENDANCE_MODE: AttendanceMode = "GPS";

export const QR_PAYLOAD_PREFIX = "SMAN6ABS";

export type AttendanceLocationDTO = {
  id: string;
  name: string;
  address?: string | null;
  latitude: number;
  longitude: number;
  radiusMeters: number;
};

export function isAttendanceMode(value: unknown): value is AttendanceMode {
  return value === "GPS" || value === "QR";
}

export function normalizeAttendanceMode(value: unknown): AttendanceMode {
  return isAttendanceMode(value) ? value : DEFAULT_ATTENDANCE_MODE;
}

export function sameClass(a: string | null | undefined, b: string | null | undefined): boolean {
  return Boolean(a && b && a.trim().toUpperCase() === b.trim().toUpperCase());
}

export function parseQrPayload(payload: string): { sessionId: string; token: string } | null {
  const parts = payload.trim().split("|");
  if (parts.length !== 3 || parts[0] !== QR_PAYLOAD_PREFIX) return null;
  const sessionId = parts[1]?.trim();
  const token = parts[2]?.trim();
  if (!sessionId || !token) return null;
  return { sessionId, token };
}
