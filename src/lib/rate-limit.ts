import { RateLimiterMemory, type RateLimiterRes } from "rate-limiter-flexible";

/**
 * Rate limiters. A single app instance runs, so in-memory storage is enough;
 * limits reset on restart, which is acceptable here. Switch to
 * RateLimiterPostgres (same API) if a second instance is ever added.
 *
 * Admin login is throttled by Better Auth itself (see lib/auth/server.ts).
 */
const limiters = {
  /**
   * /g/[token], manual code entry and /w/[tableToken] — brute-force
   * protection. Counts FAILED lookups only (see `isLimited`): at the venue
   * dozens of guests share one Wi-Fi / carrier-NAT IP, and valid scans must
   * never lock each other out.
   */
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
  /** Per table-QR session (one phone), same budget as a household. */
  photoUploadTable: new RateLimiterMemory({
    keyPrefix: "photo-table",
    points: 60,
    duration: 10 * 60,
  }),
  /**
   * Abuse ceiling per IP for table-QR uploads (re-scanning mints new
   * sessions). Generous: the whole venue may share one IP.
   */
  photoUploadTableIp: new RateLimiterMemory({
    keyPrefix: "photo-table-ip",
    points: 2000,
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

/**
 * Read-only check for failure-counting limits: callers `consume` only when an
 * attempt fails, and ask this before trying.
 */
export async function isLimited(
  name: LimiterName,
  key: string,
): Promise<RateLimitResult> {
  const limiter = limiters[name];
  const res = await limiter.get(key);
  if (res && res.consumedPoints >= limiter.points) {
    return { ok: false, retryAfterS: Math.ceil(res.msBeforeNext / 1000) };
  }
  return { ok: true };
}

/** Client IP behind Caddy (Caddy sets X-Forwarded-For; app is not exposed directly). */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
