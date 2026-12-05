import "server-only";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import {
  decodeGuestSession,
  encodeGuestSession,
  GUEST_SESSION_MAX_AGE_S,
  type GuestSessionKind,
  type GuestSessionPayload,
} from "./guest-session-core";

export const GUEST_COOKIE = "wesele_guest";

export async function setGuestSession(
  kind: GuestSessionKind,
  sub: string,
  ver: number,
) {
  const value = encodeGuestSession(
    { kind, sub, ver, iat: Math.floor(Date.now() / 1000) },
    env.GUEST_SESSION_SECRET,
  );
  (await cookies()).set(GUEST_COOKIE, value, {
    httpOnly: true,
    secure: env.APP_URL.startsWith("https://"),
    sameSite: "lax",
    path: "/",
    maxAge: GUEST_SESSION_MAX_AGE_S,
  });
}

/** Signature-checked payload only. Callers must still verify `ver` against the DB. */
export async function readGuestSession(): Promise<GuestSessionPayload | null> {
  return decodeGuestSession(
    (await cookies()).get(GUEST_COOKIE)?.value,
    env.GUEST_SESSION_SECRET,
  );
}

export async function clearGuestSession() {
  (await cookies()).delete(GUEST_COOKIE);
}

// TODO(guest-flow): getCurrentInvitation() — load invitation by payload.sub,
// reject if session_version differs, cache per request with React.cache().
