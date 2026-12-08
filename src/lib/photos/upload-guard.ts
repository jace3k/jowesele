import { mkdir, statfs } from "node:fs/promises";
import { env } from "@/lib/env";
import { uploadsRoot } from "@/lib/storage";

/**
 * Server-side protection for the wedding-day upload rush (single app
 * instance, so in-process state is the whole picture).
 */

let inFlight = 0;

/**
 * Takes one of PHOTO_UPLOAD_MAX_CONCURRENT upload slots, or returns null when
 * all are busy (the route answers 503 + Retry-After and the client retries).
 * The returned release function is idempotent.
 */
export function acquireUploadSlot(): (() => void) | null {
  if (inFlight >= env.PHOTO_UPLOAD_MAX_CONCURRENT) return null;
  inFlight++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    inFlight--;
  };
}

/** Seconds a client should wait before retrying a busy upload. */
export const BUSY_RETRY_AFTER_S = 5;

const DISK_TTL_MS = 5000;
let diskCache: { at: number; freeBytes: number } | null = null;

/** Free bytes on the uploads volume (cached a few seconds), null if unknown. */
export async function freeUploadBytes(): Promise<number | null> {
  const now = Date.now();
  if (diskCache && now - diskCache.at < DISK_TTL_MS) return diskCache.freeBytes;
  try {
    const root = uploadsRoot();
    await mkdir(root, { recursive: true });
    const s = await statfs(root);
    diskCache = { at: now, freeBytes: s.bavail * s.bsize };
    return diskCache.freeBytes;
  } catch (e) {
    console.error("[photos] statfs failed", e);
    return null;
  }
}

/**
 * False when the disk is too full to take another photo: a full disk would
 * take Postgres (same volume host) down with it.
 */
export async function hasRoomForUpload(): Promise<boolean> {
  const free = await freeUploadBytes();
  if (free === null) return true;
  const reserve = env.PHOTO_MIN_FREE_DISK_MB * 1024 * 1024;
  return free - env.MAX_UPLOAD_MB * 1024 * 1024 > reserve;
}
