"use server";

import { and, count, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { photos } from "@/db/schema";
import { deletePhotoFiles } from "@/lib/photos/files";
import { getGalleryPage, type GalleryPage } from "@/lib/photos/queries";
import {
  galleryScope,
  getPhotoSettings,
  getPhotoViewer,
} from "@/lib/photos/viewer";
import {
  galleryCursorSchema,
  photoIdSchema,
  photoIdsSchema,
} from "@/lib/validation/photos";

/** Next page of the guest gallery ("Pokaż więcej"). */
export async function loadMorePhotos(
  rawCursor: unknown,
): Promise<GalleryPage | null> {
  const viewer = await getPhotoViewer();
  const cursor = galleryCursorSchema.safeParse(rawCursor);
  if (!viewer || !cursor.success) return null;
  const scope = galleryScope(viewer, await getPhotoSettings());
  return getGalleryPage(viewer, scope, cursor.data);
}

/**
 * Cheap poll while a household's photos are processing: how many of these
 * are still in the worker queue. One indexed query, no page render.
 */
export async function countStillProcessing(rawIds: unknown): Promise<number> {
  const viewer = await getPhotoViewer();
  const ids = photoIdsSchema.safeParse(rawIds);
  if (viewer?.kind !== "invitation" || !ids.success) return 0;
  const [row] = await db
    .select({ n: count() })
    .from(photos)
    .where(
      and(
        inArray(photos.id, ids.data),
        eq(photos.invitationId, viewer.invitationId),
        eq(photos.status, "processing"),
      ),
    );
  return row?.n ?? 0;
}

/** A household removes one of its own photos (files included). */
export async function deleteOwnPhoto(rawId: unknown): Promise<{ ok: boolean }> {
  const viewer = await getPhotoViewer();
  const id = photoIdSchema.safeParse(rawId);
  if (viewer?.kind !== "invitation" || !id.success) return { ok: false };

  const [row] = await db
    .delete(photos)
    .where(
      and(eq(photos.id, id.data), eq(photos.invitationId, viewer.invitationId)),
    )
    .returning({
      originalPath: photos.originalPath,
      displayPath: photos.displayPath,
      thumbPath: photos.thumbPath,
    });
  if (!row) return { ok: false };
  await deletePhotoFiles(row);
  revalidatePath("/zdjecia");
  revalidatePath("/admin/zdjecia");
  return { ok: true };
}
