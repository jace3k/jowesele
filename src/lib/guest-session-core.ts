import { createHmac } from "node:crypto";
import { safeEqual } from "./tokens";

/**
 * Pure (framework-free) signing for guest session cookies, unit-testable.
 * Payload: kind + subject + version + issued-at, HMAC-SHA256 signed.
 *  - kind "invitation": subject = invitation id, version = invitations.session_version
 *  - kind "table":      subject = "table",        version = tableSessionVersion(settings.table_qr_token)
 */
export type GuestSessionKind = "invitation" | "table";

export interface GuestSessionPayload {
  kind: GuestSessionKind;
  sub: string;
  ver: number;
  iat: number; // unix seconds
}

export const GUEST_SESSION_MAX_AGE_S = 60 * 60 * 24 * 180; // ~6 months, covers the whole season

function sign(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function encodeGuestSession(
  payload: GuestSessionPayload,
  secret: string,
): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${sign(data, secret)}`;
}

export function decodeGuestSession(
  value: string | undefined,
  secret: string,
  nowS: number = Math.floor(Date.now() / 1000),
): GuestSessionPayload | null {
  if (!value || value.length > 1024) return null;
  const [data, sig, extra] = value.split(".");
  if (!data || !sig || extra !== undefined) return null;
  if (!safeEqual(sig, sign(data, secret))) return null;
  try {
    const p = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8"),
    ) as GuestSessionPayload;
    if (p.kind !== "invitation" && p.kind !== "table") return null;
    if (
      typeof p.sub !== "string" ||
      typeof p.ver !== "number" ||
      typeof p.iat !== "number"
    )
      return null;
    if (nowS - p.iat > GUEST_SESSION_MAX_AGE_S) return null;
    return p;
  } catch {
    return null;
  }
}
