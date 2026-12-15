import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { QR_PAYLOAD_PREFIX } from "@/lib/attendance-shared";

export const QR_WINDOW_MS = 30_000;
/** A scan that starts just before rotation still gets a short grace period. */
const QR_ACCEPTED_PREVIOUS_WINDOWS = 1;

function qrSignature(sessionId: string, secret: string, windowIndex: number): string {
  return createHmac("sha256", secret)
    .update(`${sessionId}:${windowIndex}`)
    .digest("base64url");
}

export function generateQrSecret(): string {
  return randomBytes(32).toString("hex");
}

export function createQrToken(
  sessionId: string,
  secret: string,
  at = Date.now(),
): { payload: string; expiresInSeconds: number; windowSeconds: number } {
  const windowIndex = Math.floor(at / QR_WINDOW_MS);
  const token = `${windowIndex}.${qrSignature(sessionId, secret, windowIndex)}`;
  const nextRotation = (windowIndex + 1) * QR_WINDOW_MS;
  return {
    payload: `${QR_PAYLOAD_PREFIX}|${sessionId}|${token}`,
    expiresInSeconds: Math.max(1, Math.ceil((nextRotation - at) / 1000)),
    windowSeconds: QR_WINDOW_MS / 1000,
  };
}

export function verifyQrToken(
  sessionId: string,
  secret: string,
  token: string,
  at = Date.now(),
): boolean {
  const [windowPart, signature, ...rest] = token.split(".");
  if (!windowPart || !signature || rest.length > 0 || !/^\d+$/.test(windowPart)) {
    return false;
  }
  const windowIndex = Number(windowPart);
  const currentWindow = Math.floor(at / QR_WINDOW_MS);
  if (
    windowIndex > currentWindow ||
    windowIndex < currentWindow - QR_ACCEPTED_PREVIOUS_WINDOWS
  ) {
    return false;
  }
  const expected = qrSignature(sessionId, secret, windowIndex);
  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  return (
    receivedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(receivedBuffer, expectedBuffer)
  );
}

/** Never send the QR signing secret to the browser. */
export function withoutQrSecret<T extends { qrSecret?: string | null }>(
  session: T,
): Omit<T, "qrSecret"> {
  const { qrSecret: _secret, ...safe } = session;
  return safe;
}
