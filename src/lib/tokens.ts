import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Invitation tokens are bearer secrets printed as QR codes.
 * 16 random bytes = 128 bits of entropy, base64url → 22 chars, URL-safe.
 */
export const TOKEN_BYTES = 16;
export const TOKEN_LENGTH = 22;

export function generateToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

/**
 * Invitation codes are short so guests can retype them: 6 chars, stored
 * uppercase, case-insensitive on input. The alphabet drops look-alikes
 * (0/O, 1/I/L). Brute force is limited by rate-limiting (`tokenLookup`).
 */
export const INVITATION_CODE_LENGTH = 6;
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_RE = /^[A-Z0-9]{6}$/;

export function generateInvitationCode(): string {
  let code = "";
  while (code.length < INVITATION_CODE_LENGTH) {
    for (const b of randomBytes(16)) {
      // 248 = largest multiple of the alphabet size below 256 (no modulo bias)
      if (b < 248 && code.length < INVITATION_CODE_LENGTH) {
        code += CODE_ALPHABET[b % CODE_ALPHABET.length];
      }
    }
  }
  return code;
}

/** Uppercases user input so lookups are case-insensitive. */
export function normalizeInvitationCode(value: string): string {
  return value.trim().toUpperCase();
}

/** Cheap shape check before touching the DB (rejects junk / oversize input). */
export function isWellFormedToken(value: unknown): value is string {
  return typeof value === "string" && CODE_RE.test(value);
}

const SECRET_TOKEN_RE = /^[A-Za-z0-9_-]{22}$/;

/** Shape check for 128-bit `generateToken()` secrets (helper links) before any DB lookup. */
export function isWellFormedCrewToken(value: unknown): value is string {
  return typeof value === "string" && SECRET_TOKEN_RE.test(value);
}

/** Constant-time string comparison (for comparing secrets outside SQL lookups). */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/**
 * Session version of a table-QR cookie, derived from the current table token:
 * regenerating the token changes it, which revokes every old table cookie.
 */
export function tableSessionVersion(tableToken: string): number {
  return createHash("sha256").update(tableToken).digest().readUInt32BE(0);
}

/** Short, human-friendly id fragment for file names (`anna-i-piotr-3f9a1c.svg`). */
export function shortId(uuid: string): string {
  return uuid.replace(/-/g, "").slice(0, 6);
}
