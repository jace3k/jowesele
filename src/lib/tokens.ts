import { randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Invitation tokens are bearer secrets printed as QR codes.
 * 16 random bytes = 128 bits of entropy, base64url → 22 chars, URL-safe.
 */
export const TOKEN_BYTES = 16;
export const TOKEN_LENGTH = 22;
const TOKEN_RE = /^[A-Za-z0-9_-]{22}$/;

export function generateToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

/** Cheap shape check before touching the DB (rejects junk / oversize input). */
export function isWellFormedToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_RE.test(value);
}

/** Constant-time string comparison (for comparing secrets outside SQL lookups). */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Short, human-friendly id fragment for file names (`anna-i-piotr-3f9a1c.svg`). */
export function shortId(uuid: string): string {
  return uuid.replace(/-/g, "").slice(0, 6);
}
