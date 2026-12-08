import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { settings } from "@/db/schema";
import type { PhotoViewer } from "@/lib/photos/viewer";

/**
 * Who may do what on the music page. The viewer is the photo viewer
 * (admin / invitation / table session, verified against the DB).
 */
export type MusicSettings = {
  enabled: boolean;
  moderation: boolean;
  public: boolean;
  limit: number;
  deadline: Date | null;
};

export const getMusicSettings = cache(async (): Promise<MusicSettings> => {
  const row = await db.query.settings.findFirst({
    columns: {
      musicEnabled: true,
      musicModeration: true,
      musicPublic: true,
      musicRequestLimit: true,
      musicRequestDeadline: true,
    },
    where: eq(settings.id, 1),
  });
  return {
    enabled: row?.musicEnabled ?? false,
    moderation: row?.musicModeration ?? false,
    public: row?.musicPublic ?? false,
    limit: row?.musicRequestLimit ?? 5,
    deadline: row?.musicRequestDeadline ?? null,
  };
});

export function deadlinePassed(s: MusicSettings, now = new Date()): boolean {
  return s.deadline !== null && now.getTime() > s.deadline.getTime();
}

/** Why a viewer can't add a request right now (null = they can). */
export function requestBlock(
  viewer: PhotoViewer,
  s: MusicSettings,
): "disabled" | "deadline" | null {
  if (viewer.kind === "admin") return null;
  if (!s.enabled) return "disabled";
  if (deadlinePassed(s)) return "deadline";
  return null;
}

/** The list of everyone's approved requests. */
export function canSeeList(viewer: PhotoViewer, s: MusicSettings): boolean {
  return viewer.kind === "admin" || (s.enabled && s.public);
}

/** Households vote; table sessions and admins only see the counts. */
export function canVote(viewer: PhotoViewer, s: MusicSettings): boolean {
  return viewer.kind === "invitation" && s.enabled && s.public;
}
