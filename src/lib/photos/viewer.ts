import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { invitations, settings } from "@/db/schema";
import { getAdminSession } from "@/lib/auth/session";
import { readGuestSession } from "@/lib/guest-session";
import { tableSessionVersion } from "@/lib/tokens";

/**
 * Who is looking at photos. Guest cookies are verified against the DB
 * (invitation session version), so a revoked invitation link loses access.
 */
export type PhotoViewer =
  | { kind: "admin"; name: string }
  | { kind: "invitation"; invitationId: string; displayName: string }
  | { kind: "table" };

export const getPhotoViewer = cache(async (): Promise<PhotoViewer | null> => {
  const session = await readGuestSession();
  if (session?.kind === "invitation") {
    const inv = await db.query.invitations.findFirst({
      columns: { id: true, sessionVersion: true, displayName: true },
      where: eq(invitations.id, session.sub),
    });
    if (inv && inv.sessionVersion === session.ver) {
      return {
        kind: "invitation",
        invitationId: inv.id,
        displayName: inv.displayName,
      };
    }
  }
  // An admin looking at the guest site wins over a table cookie.
  const admin = await getAdminSession();
  if (admin) return { kind: "admin", name: admin.user.name };
  if (session?.kind === "table") {
    const row = await db.query.settings.findFirst({
      columns: { tableQrToken: true },
      where: eq(settings.id, 1),
    });
    if (row && tableSessionVersion(row.tableQrToken) === session.ver) {
      return { kind: "table" };
    }
  }
  return null;
});

/** Admin session only (route handlers that must not fall back to guest access). */
export async function getAdminViewer(): Promise<PhotoViewer | null> {
  const admin = await getAdminSession();
  return admin ? { kind: "admin", name: admin.user.name } : null;
}

export type PhotoSettings = {
  photoUploadEnabled: boolean;
  galleryPublicToGuests: boolean;
};

export async function getPhotoSettings(): Promise<PhotoSettings> {
  const row = await db.query.settings.findFirst({
    columns: { photoUploadEnabled: true, galleryPublicToGuests: true },
    where: eq(settings.id, 1),
  });
  return {
    photoUploadEnabled: row?.photoUploadEnabled ?? false,
    galleryPublicToGuests: row?.galleryPublicToGuests ?? false,
  };
}

/**
 * What part of the gallery a viewer may see:
 *  - "all": every ready photo (admins: every photo, any status)
 *  - "own": only the invitation's own photos (gallery not public yet)
 *  - "none": table session while the gallery is not public
 */
export type GalleryScope = "all" | "own" | "none";

export function galleryScope(
  viewer: PhotoViewer,
  s: PhotoSettings,
): GalleryScope {
  if (viewer.kind === "admin" || s.galleryPublicToGuests) return "all";
  return viewer.kind === "invitation" ? "own" : "none";
}

export function canUpload(viewer: PhotoViewer, s: PhotoSettings): boolean {
  return viewer.kind === "admin" || s.photoUploadEnabled;
}
