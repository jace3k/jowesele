import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { settings } from "@/db/schema";
import type { PhotoViewer } from "@/lib/photos/viewer";

/**
 * Who may do what in the guestbook. The viewer is the photo viewer
 * (admin / invitation / table session, verified against the DB).
 */
export type GuestbookSettings = {
  enabled: boolean;
  moderation: boolean;
  public: boolean;
  tableWriting: boolean;
  weddingDate: string;
};

export const getGuestbookSettings = cache(
  async (): Promise<GuestbookSettings> => {
    const row = await db.query.settings.findFirst({
      columns: {
        guestbookEnabled: true,
        guestbookModeration: true,
        guestbookPublic: true,
        guestbookTableWriting: true,
        weddingDate: true,
      },
      where: eq(settings.id, 1),
    });
    return {
      enabled: row?.guestbookEnabled ?? false,
      moderation: row?.guestbookModeration ?? true,
      public: row?.guestbookPublic ?? false,
      tableWriting: row?.guestbookTableWriting ?? false,
      weddingDate: row?.weddingDate ?? "2099-01-01",
    };
  },
);

export function canWrite(viewer: PhotoViewer, s: GuestbookSettings): boolean {
  if (viewer.kind === "admin") return true;
  if (!s.enabled) return false;
  return viewer.kind === "invitation" || s.tableWriting;
}

/** The wall of approved entries from everyone. */
export function canSeeWall(viewer: PhotoViewer, s: GuestbookSettings): boolean {
  return viewer.kind === "admin" || (s.enabled && s.public);
}

/** Time capsules open on the first wedding anniversary (YYYY-MM-DD). */
export function capsuleOpensOn(weddingDate: string): string {
  const [y, m, d] = weddingDate.split("-");
  // 29 February weddings open on 1 March in common years: good enough.
  const next = `${Number(y) + 1}-${m}-${d}`;
  return Number.isNaN(Date.parse(next)) ? `${Number(y) + 1}-03-01` : next;
}
