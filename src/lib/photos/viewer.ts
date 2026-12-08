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
 * (invitation session version / current table token), so a revoked link
 * loses access.
 */
export type PhotoViewer =
  | { kind: "admin"; name: string }
  | { kind: "invitation"; invitationId: string; displayName: string }
  /** `sessionId` is per phone (set by /w/[tableToken]). */
  | { kind: "table"; sessionId: string };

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
    const { tableQrToken } = await getPhotoSettings();
    if (tableQrToken && tableSessionVersion(tableQrToken) === session.ver) {
      return { kind: "table", sessionId: session.sub };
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
  tableQrToken: string | null;
};

/**
 * Every thumbnail request needs these, so they are cached in-process for a
 * few seconds (one app instance). Saving settings invalidates immediately.
 * The cache sits on globalThis because the production build loads this module
 * separately for Server Actions and for route handlers.
 */
const SETTINGS_TTL_MS = 5000;
const shared = globalThis as typeof globalThis & {
  photoSettingsCache?: { at: number; value: Promise<PhotoSettings> };
};

export function getPhotoSettings(): Promise<PhotoSettings> {
  const now = Date.now();
  let cached = shared.photoSettingsCache;
  if (!cached || now - cached.at > SETTINGS_TTL_MS) {
    const value = db.query.settings
      .findFirst({
        columns: {
          photoUploadEnabled: true,
          galleryPublicToGuests: true,
          tableQrToken: true,
        },
        where: eq(settings.id, 1),
      })
      .then((row) => ({
        photoUploadEnabled: row?.photoUploadEnabled ?? false,
        galleryPublicToGuests: row?.galleryPublicToGuests ?? false,
        tableQrToken: row?.tableQrToken ?? null,
      }));
    // A failed query must not stick in the cache.
    value.catch(() => (shared.photoSettingsCache = undefined));
    cached = { at: now, value };
    shared.photoSettingsCache = cached;
  }
  return cached.value;
}

/** Call after changing photo toggles or the table token. */
export function invalidatePhotoSettings(): void {
  shared.photoSettingsCache = undefined;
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
