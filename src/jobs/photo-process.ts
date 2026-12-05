import type { JobPayload } from "./definitions";

/**
 * Photo pipeline (runs in the worker):
 *  1. load photo row (status=processing), resolve original via lib/storage
 *  2. HEIC/HEIF → JPEG with heic-convert (sharp prebuilt binaries can't decode HEIC)
 *  3. sharp: .rotate() (EXIF orientation) → strip metadata (default when not calling .withMetadata())
 *  4. display: max 2048px long edge, WebP q≈80; thumb: ~400px WebP
 *  5. update width/height/paths/takenAt, status=ready — or status=failed + error
 */
export async function processPhoto(
  payload: JobPayload<"photo.process">,
): Promise<void> {
  // TODO(photos): implement pipeline described above.
  console.info(`[photo.process] TODO process photo ${payload.photoId}`);
}
