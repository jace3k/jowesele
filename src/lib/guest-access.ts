import "server-only";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { daysUntil } from "@/lib/dates";
import { getPhotoViewer, type PhotoViewer } from "@/lib/photos/viewer";

/**
 * Calendar days (Europe/Warsaw) before the wedding day from which the info
 * pages open to everyone, so guests without their code still find them.
 */
const PUBLIC_INFO_DAYS_BEFORE = 2;

export const isPublicInfoOpen = cache(async (): Promise<boolean> => {
  const row = await db.query.settings.findFirst({
    columns: { weddingDate: true },
    where: eq(settings.id, 1),
  });
  return !!row && daysUntil(row.weddingDate) <= PUBLIC_INFO_DAYS_BEFORE;
});

/**
 * Guard for the info pages (day plan, accommodation): any verified viewer, or
 * anyone once the public window is open. Returns null for a public visitor,
 * who must not get anything meant for guests only.
 */
export async function requireInfoAccess(): Promise<PhotoViewer | null> {
  const viewer = await getPhotoViewer();
  if (!viewer && !(await isPublicInfoOpen())) redirect("/");
  return viewer;
}
