import { RateLimiterMemory, type RateLimiterRes } from "rate-limiter-flexible";

/**
 * Rate limiters. A single app instance runs, so in-memory storage is enough;
 * limits reset on restart, which is acceptable here. Switch to
 * RateLimiterPostgres (same API) if a second instance is ever added.
 *
 * Admin login is throttled by Better Auth itself (see lib/auth/server.ts).
 */
const limiters = {
  /** /g/[token] and manual code entry — brute-force protection. */
  tokenLookup: new RateLimiterMemory({
    keyPrefix: "token",
    points: 20,
    duration: 15 * 60,
  }),
  /** /ekipa/[token] helper links — brute-force protection. */
  crewLookup: new RateLimiterMemory({
    keyPrefix: "crew",
    points: 20,
    duration: 15 * 60,
  }),
  /** /dj/[token] read-only DJ list: brute-force protection. */
  djLookup: new RateLimiterMemory({
    keyPrefix: "dj",
    points: 20,
    duration: 15 * 60,
  }),
  rsvpSubmit: new RateLimiterMemory({
    keyPrefix: "rsvp",
    points: 20,
    duration: 60 * 60,
  }),
  /** Contact details + notification consent on the invitation page. */
  contactSave: new RateLimiterMemory({
    keyPrefix: "contact",
    points: 20,
    duration: 60 * 60,
  }),
  photoUpload: new RateLimiterMemory({
    keyPrefix: "photo",
    points: 60,
    duration: 10 * 60,
  }),
  /** Stricter: anonymous table-QR uploads share one secret. */
  photoUploadTable: new RateLimiterMemory({
    keyPrefix: "photo-table",
    points: 30,
    duration: 10 * 60,
  }),
  guestbook: new RateLimiterMemory({
    keyPrefix: "guestbook",
    points: 5,
    duration: 60 * 60,
  }),
  songRequest: new RateLimiterMemory({
    keyPrefix: "song",
    points: 10,
    duration: 60 * 60,
  }),
} as const;

export type LimiterName = keyof typeof limiters;

export type RateLimitResult = { ok: true } | { ok: false; retryAfterS: number };

export async function consume(
  name: LimiterName,
  key: string,
): Promise<RateLimitResult> {
  try {
    await limiters[name].consume(key);
    return { ok: true };
  } catch (e) {
    if (e instanceof Error) throw e; // real error, not a rejection
    return {
      ok: false,
      retryAfterS: Math.ceil((e as RateLimiterRes).msBeforeNext / 1000),
    };
  }
}

/** Client IP behind Caddy (Caddy sets X-Forwarded-For; app is not exposed directly). */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
