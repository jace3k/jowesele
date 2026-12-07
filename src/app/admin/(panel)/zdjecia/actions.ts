"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { photos } from "@/db/schema";
import { enqueue } from "@/jobs/boss";
import { requireAdmin } from "@/lib/auth/session";
import { deletePhotoFiles } from "@/lib/photos/files";
import { photoIdSchema, photoIdsSchema } from "@/lib/validation/photos";

function revalidate() {
  revalidatePath("/admin/zdjecia");
  revalidatePath("/zdjecia");
}

/** Hide ready photos from guests, or bring hidden ones back. */
export async function setPhotosHidden(
  rawIds: unknown,
  hidden: boolean,
): Promise<{ ok: boolean; count: number }> {
  await requireAdmin();
  const ids = photoIdsSchema.safeParse(rawIds);
  if (!ids.success || typeof hidden !== "boolean") {
    return { ok: false, count: 0 };
  }
  const changed = await db
    .update(photos)
    .set({ status: hidden ? "hidden" : "ready" })
    .where(
      and(
        inArray(photos.id, ids.data),
        eq(photos.status, hidden ? "ready" : "hidden"),
      ),
    )
    .returning({ id: photos.id });
  revalidate();
  return { ok: true, count: changed.length };
}

/** Permanently deletes photos, originals included. */
export async function deletePhotos(
  rawIds: unknown,
): Promise<{ ok: boolean; count: number }> {
  await requireAdmin();
  const ids = photoIdsSchema.safeParse(rawIds);
  if (!ids.success) return { ok: false, count: 0 };
  const rows = await db
    .delete(photos)
    .where(inArray(photos.id, ids.data))
    .returning({
      originalPath: photos.originalPath,
      displayPath: photos.displayPath,
      thumbPath: photos.thumbPath,
    });
  await Promise.all(rows.map(deletePhotoFiles));
  revalidate();
  return { ok: true, count: rows.length };
}

/** Re-runs processing for a failed photo. */
export async function retryPhoto(rawId: unknown): Promise<{ ok: boolean }> {
  await requireAdmin();
  const id = photoIdSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const [row] = await db
    .update(photos)
    .set({ status: "processing", error: null })
    .where(and(eq(photos.id, id.data), eq(photos.status, "failed")))
    .returning({ id: photos.id });
  if (!row) return { ok: false };
  await enqueue("photo.process", { photoId: row.id });
  revalidate();
  return { ok: true };
}
