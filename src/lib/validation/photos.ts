import { z } from "zod";

/**
 * Photo schemas shared by the upload UI (UX only), the upload route and the
 * Server Actions (authoritative).
 */

/** MIME types accepted after magic-byte sniffing, with the stored extension. */
export const PHOTO_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
} as const;
export type PhotoMime = keyof typeof PHOTO_TYPES;

export function isPhotoMime(mime: string): mime is PhotoMime {
  return Object.hasOwn(PHOTO_TYPES, mime);
}

/** Client pre-check: browsers often report HEIC with an empty type. */
export function looksLikePhotoFile(file: { name: string; type: string }) {
  if (file.type) return isPhotoMime(file.type) || file.type === "image/jpg";
  return /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name);
}

/** Optional caption typed by table-QR uploaders ("Ania i Tomek"). */
export const uploaderNameSchema = z
  .string()
  .trim()
  .max(60)
  .transform((s) => s || null);

export const photoIdSchema = z.uuid();

/** Bulk admin moderation: at most one page of tiles at a time. */
export const photoIdsSchema = z.array(photoIdSchema).min(1).max(200);

/** Keyset cursor for the guest gallery ("Pokaż więcej"). */
export const galleryCursorSchema = z.object({
  createdAt: z.iso.datetime(),
  id: z.uuid(),
});
export type GalleryCursor = z.infer<typeof galleryCursorSchema>;

export const ADMIN_PHOTO_FILTERS = [
  "visible",
  "hidden",
  "issues",
  "all",
] as const;
export type AdminPhotoFilter = (typeof ADMIN_PHOTO_FILTERS)[number];

export const zipScopeSchema = z.enum(["visible", "all"]).catch("visible");
