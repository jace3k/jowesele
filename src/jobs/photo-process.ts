import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import convertHeic from "heic-convert";
import sharp from "sharp";
import { db } from "@/db";
import { photos } from "@/db/schema";
import { deletePhotoFiles } from "@/lib/photos/files";
import { derivedRelPath, resolveUploadPath } from "@/lib/storage";
import type { JobPayload } from "./definitions";

// Small VPS: no libvips operation cache, one thread per image (the worker
// already runs PHOTO_WORKER_CONCURRENCY images in parallel).
sharp.cache(false);
sharp.concurrency(1);

const DISPLAY_PX = 2048;
const THUMB_PX = 480;

/**
 * Serializes HEIC decoding: a 48 MP iPhone photo needs a few hundred MB while
 * it decodes, and the worker container is capped at 1 GB.
 */
let heicChain: Promise<unknown> = Promise.resolve();
function oneAtATime<T>(task: () => Promise<T>): Promise<T> {
  const run = heicChain.then(task, task);
  heicChain = run.catch(() => {});
  return run;
}

/**
 * Photo pipeline (runs in the worker):
 *  1. load the photo row; skip unless status=processing (deleted, retried twice…)
 *  2. HEIC/HEIF → JPEG with heic-convert (sharp prebuilt binaries can't decode HEIC)
 *  3. sharp: .rotate() (EXIF orientation); metadata is stripped because
 *     .withMetadata() is never called — derived files carry no EXIF/GPS
 *  4. display: ≤2048px long edge, WebP q80; thumb: ≤480px WebP q72
 *  5. status=ready with width/height/paths. On the final failed attempt:
 *     status=failed + error (earlier attempts rethrow so pg-boss retries).
 */
export async function processPhoto(
  payload: JobPayload<"photo.process">,
  attempt: { final: boolean },
): Promise<void> {
  const row = await db.query.photos.findFirst({
    columns: { id: true, status: true, originalPath: true, mime: true },
    where: eq(photos.id, payload.photoId),
  });
  if (!row || row.status !== "processing") return;

  try {
    const originalAbs = resolveUploadPath(row.originalPath);
    if (!originalAbs) throw new Error("invalid original path");
    // JPEG/PNG/WebP: libvips reads the file itself, sequentially (shrink-on-
    // load keeps even 50 MP photos small in memory). HEIC is decoded in JS/
    // wasm into one big buffer, so only one of those runs at a time.
    const input: string | Buffer =
      row.mime === "image/heic" || row.mime === "image/heif"
        ? await oneAtATime(async () =>
            Buffer.from(
              await convertHeic({
                buffer: await readFile(originalAbs),
                format: "JPEG",
                quality: 0.92,
              }),
            ),
          )
        : originalAbs;

    const displayPath = derivedRelPath("display", row.originalPath);
    const thumbPath = derivedRelPath("thumbs", row.originalPath);
    const displayAbs = resolveUploadPath(displayPath);
    const thumbAbs = resolveUploadPath(thumbPath);
    if (!displayAbs || !thumbAbs) throw new Error("invalid derived path");
    await mkdir(path.dirname(displayAbs), { recursive: true });
    await mkdir(path.dirname(thumbAbs), { recursive: true });

    const base = sharp(input, { sequentialRead: true }).rotate();
    const display = await base
      .clone()
      .resize(DISPLAY_PX, DISPLAY_PX, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 80 })
      .toFile(displayAbs);
    await base
      .clone()
      .resize(THUMB_PX, THUMB_PX, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 72 })
      .toFile(thumbAbs);

    const updated = await db
      .update(photos)
      .set({
        status: "ready",
        displayPath,
        thumbPath,
        width: display.width,
        height: display.height,
        error: null,
      })
      .where(and(eq(photos.id, row.id), eq(photos.status, "processing")))
      .returning({ id: photos.id });
    // Deleted (or moderated) while we worked: don't leave orphaned files.
    if (updated.length === 0) {
      const gone = !(await db.query.photos.findFirst({
        columns: { id: true },
        where: eq(photos.id, row.id),
      }));
      if (gone) {
        await deletePhotoFiles({
          originalPath: row.originalPath,
          displayPath,
          thumbPath,
        });
      }
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error(`[photo.process] ${row.id} failed: ${message}`);
    if (!attempt.final) throw e;
    await db
      .update(photos)
      .set({ status: "failed", error: message.slice(0, 500) })
      .where(eq(photos.id, row.id));
  }
}
