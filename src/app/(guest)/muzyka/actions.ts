"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { db } from "@/db";
import { songRequests, songVotes } from "@/db/schema";
import { looksOffensive } from "@/lib/guestbook/moderation";
import {
  canSeeList,
  canVote,
  getMusicSettings,
  requestBlock,
} from "@/lib/music/access";
import { songKey } from "@/lib/music/normalize";
import {
  countOwnSongs,
  getListPage,
  type GuestSort,
  type ListPage,
} from "@/lib/music/queries";
import { getPhotoViewer } from "@/lib/photos/viewer";
import { clientIp, consume } from "@/lib/rate-limit";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import {
  guestSongSchema,
  listPageSchema,
  songIdSchema,
} from "@/lib/validation/music";

export type AddSongResult =
  | { ok: true; outcome: "published" | "pending" | "avoid" | "voted" }
  | {
      ok: false;
      error: "fields" | "rate" | "limit" | "closed" | "deadline" | "session";
      fields?: Record<string, string>;
    };

function revalidate() {
  revalidatePath("/muzyka");
  revalidatePath("/admin/muzyka");
}

/** A household, a table-QR guest or an admin (from the guest site) adds a wish. */
export async function addSong(input: unknown): Promise<AddSongResult> {
  const viewer = await getPhotoViewer();
  if (!viewer) return { ok: false, error: "session" };
  const s = await getMusicSettings();
  const block = requestBlock(viewer, s);
  if (block) {
    return { ok: false, error: block === "deadline" ? "deadline" : "closed" };
  }

  const parsed = guestSongSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "fields", fields: fieldErrors(parsed.error) };
  }

  if (viewer.kind !== "admin") {
    const key =
      viewer.kind === "invitation"
        ? viewer.invitationId
        : `table:${clientIp(await headers())}`;
    if (!(await consume("songRequest", key)).ok) {
      return { ok: false, error: "rate" };
    }
  }
  const invitationId =
    viewer.kind === "invitation" ? viewer.invitationId : null;
  if (invitationId && (await countOwnSongs(invitationId)) >= s.limit) {
    return { ok: false, error: "limit" };
  }

  const { kind, title, artist, link, requesterName } = parsed.data;
  const dedication = kind === "request" ? parsed.data.dedication : null;
  const normalizedKey = songKey(title, artist);

  // Someone already asked for this song: a household's request becomes a vote.
  if (invitationId && kind === "request") {
    const existing = await db.query.songRequests.findFirst({
      columns: { id: true },
      where: and(
        eq(songRequests.normalizedKey, normalizedKey),
        eq(songRequests.kind, "request"),
        ne(songRequests.status, "hidden"),
      ),
    });
    if (existing) {
      await db
        .insert(songVotes)
        .values({ requestId: existing.id, invitationId })
        .onConflictDoNothing();
      revalidate();
      return { ok: true, outcome: "voted" };
    }
  }

  const flagged = looksOffensive(
    title,
    artist ?? "",
    dedication ?? "",
    requesterName ?? "",
  );
  const status =
    viewer.kind === "admin" || (!s.moderation && !flagged)
      ? "approved"
      : "pending";

  const [row] = await db
    .insert(songRequests)
    .values({
      invitationId,
      source: viewer.kind,
      kind,
      title,
      artist,
      linkPlatform: link?.platform ?? null,
      linkId: link?.id ?? null,
      requesterName: viewer.kind === "table" ? requesterName : null,
      dedication,
      status,
      flagged,
      normalizedKey,
    })
    .returning({ id: songRequests.id });
  // The requester's own vote: votes = households who want the song.
  if (row && invitationId && kind === "request") {
    await db
      .insert(songVotes)
      .values({ requestId: row.id, invitationId })
      .onConflictDoNothing();
  }
  revalidate();
  return {
    ok: true,
    outcome:
      kind === "do_not_play"
        ? "avoid"
        : status === "approved"
          ? "published"
          : "pending",
  };
}

/** A household removes its own wish while the DJ hasn't acted on it. */
export async function deleteOwnSong(rawId: unknown): Promise<{ ok: boolean }> {
  const viewer = await getPhotoViewer();
  const id = songIdSchema.safeParse(rawId);
  if (viewer?.kind !== "invitation" || !id.success) return { ok: false };
  const rows = await db
    .delete(songRequests)
    .where(
      and(
        eq(songRequests.id, id.data),
        eq(songRequests.invitationId, viewer.invitationId),
        eq(songRequests.djStatus, "new"),
      ),
    )
    .returning({ id: songRequests.id });
  if (rows.length === 0) return { ok: false };
  revalidate();
  return { ok: true };
}

/** Vote or un-vote a listed request (households only, not on their own). */
export async function toggleVote(
  rawId: unknown,
): Promise<{ ok: boolean; voted: boolean }> {
  const viewer = await getPhotoViewer();
  const id = songIdSchema.safeParse(rawId);
  if (viewer?.kind !== "invitation" || !id.success) {
    return { ok: false, voted: false };
  }
  if (!canVote(viewer, await getMusicSettings())) {
    return { ok: false, voted: false };
  }
  const song = await db.query.songRequests.findFirst({
    columns: { id: true, invitationId: true },
    where: and(
      eq(songRequests.id, id.data),
      eq(songRequests.status, "approved"),
      eq(songRequests.kind, "request"),
    ),
  });
  if (!song || song.invitationId === viewer.invitationId) {
    return { ok: false, voted: false };
  }

  const removed = await db
    .delete(songVotes)
    .where(
      and(
        eq(songVotes.requestId, song.id),
        eq(songVotes.invitationId, viewer.invitationId),
      ),
    )
    .returning({ requestId: songVotes.requestId });
  if (removed.length === 0) {
    await db
      .insert(songVotes)
      .values({ requestId: song.id, invitationId: viewer.invitationId })
      .onConflictDoNothing();
  }
  revalidatePath("/admin/muzyka");
  return { ok: true, voted: removed.length === 0 };
}

/** Another page of the guest list ("Pokaż więcej" or a sort change). */
export async function loadListPage(
  rawPage: unknown,
  rawSort: unknown,
): Promise<ListPage | null> {
  const viewer = await getPhotoViewer();
  const page = listPageSchema.safeParse(rawPage);
  if (!viewer || !page.success) return null;
  if (!canSeeList(viewer, await getMusicSettings())) return null;
  const sort: GuestSort = rawSort === "newest" ? "newest" : "popular";
  return getListPage(viewer, page.data, sort);
}
