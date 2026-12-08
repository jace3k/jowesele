"use server";

import { and, asc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { musicMoments, settings, songRequests, songVotes } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { songKey } from "@/lib/music/normalize";
import { duplicateIdsOf } from "@/lib/music/queries";
import { generateToken } from "@/lib/tokens";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import {
  adminSongSchema,
  adminSongUpdateSchema,
  DEDICATION_ADMIN_MAX,
  djStatusSchema,
  momentSchema,
  songIdSchema,
  songIdsSchema,
} from "@/lib/validation/music";

type Result = { ok: boolean; count?: number };
export type FormResult =
  { ok: true } | { ok: false; fields: Record<string, string> };

function revalidate() {
  revalidatePath("/admin/muzyka", "layout");
  revalidatePath("/muzyka");
}

/** Approve (or restore) requests, or hide them from guests. */
export async function setSongsStatus(
  rawIds: unknown,
  rawStatus: unknown,
): Promise<Result> {
  await requireAdmin();
  const ids = songIdsSchema.safeParse(rawIds);
  if (!ids.success || (rawStatus !== "approved" && rawStatus !== "hidden")) {
    return { ok: false };
  }
  const rows = await db
    .update(songRequests)
    .set(
      rawStatus === "approved"
        ? { status: "approved", flagged: false }
        : { status: "hidden" },
    )
    .where(inArray(songRequests.id, ids.data))
    .returning({ id: songRequests.id });
  revalidate();
  return { ok: true, count: rows.length };
}

/** The DJ plan: new / planned / played / rejected. */
export async function setSongsDjStatus(
  rawIds: unknown,
  rawStatus: unknown,
): Promise<Result> {
  await requireAdmin();
  const ids = songIdsSchema.safeParse(rawIds);
  const status = djStatusSchema.safeParse(rawStatus);
  if (!ids.success || !status.success) return { ok: false };
  const rows = await db
    .update(songRequests)
    .set({ djStatus: status.data })
    .where(inArray(songRequests.id, ids.data))
    .returning({ id: songRequests.id });
  revalidate();
  return { ok: true, count: rows.length };
}

/** Permanently deletes requests (votes cascade). */
export async function deleteSongs(rawIds: unknown): Promise<Result> {
  await requireAdmin();
  const ids = songIdsSchema.safeParse(rawIds);
  if (!ids.success) return { ok: false };
  const rows = await db
    .delete(songRequests)
    .where(inArray(songRequests.id, ids.data))
    .returning({ id: songRequests.id });
  revalidate();
  return { ok: true, count: rows.length };
}

const STATUS_RANK = { approved: 2, pending: 1, hidden: 0 } as const;
const DJ_RANK = { played: 3, planned: 2, rejected: 1, new: 0 } as const;

/**
 * Merges requests into the one with the most votes (oldest on a tie): votes
 * and requesting households move to it, dedications are appended, the best
 * moderation and DJ status win, the rest are deleted.
 */
async function merge(ids: string[]): Promise<boolean> {
  return db.transaction(async (tx) => {
    const rows = await tx
      .select({
        id: songRequests.id,
        invitationId: songRequests.invitationId,
        kind: songRequests.kind,
        status: songRequests.status,
        djStatus: songRequests.djStatus,
        dedication: songRequests.dedication,
        createdAt: songRequests.createdAt,
        votes:
          sql<number>`(select count(*) from ${songVotes} where ${songVotes.requestId} = ${songRequests.id})`.mapWith(
            Number,
          ),
      })
      .from(songRequests)
      .where(inArray(songRequests.id, ids))
      .orderBy(asc(songRequests.createdAt))
      .for("update");
    if (rows.length < 2) return false;

    const keep = rows.reduce((best, r) => (r.votes > best.votes ? r : best));
    const others = rows.filter((r) => r.id !== keep.id);
    const otherIds = others.map((r) => r.id);

    await tx
      .insert(songVotes)
      .select(
        tx
          .select({
            requestId: sql<string>`${keep.id}::uuid`.as("request_id"),
            invitationId: songVotes.invitationId,
            createdAt: songVotes.createdAt,
          })
          .from(songVotes)
          .where(inArray(songVotes.requestId, otherIds)),
      )
      .onConflictDoNothing();
    const requesters = [
      ...new Set(
        others
          .filter((r) => r.kind === "request" && r.invitationId)
          .map((r) => r.invitationId!),
      ),
    ];
    if (keep.kind === "request" && requesters.length > 0) {
      await tx
        .insert(songVotes)
        .values(
          requesters.map((invitationId) => ({
            requestId: keep.id,
            invitationId,
          })),
        )
        .onConflictDoNothing();
    }

    const dedications = rows
      .map((r) => r.dedication?.trim())
      .filter((d): d is string => !!d);
    const dedication =
      [...new Set(dedications)].join(" · ").slice(0, DEDICATION_ADMIN_MAX) ||
      null;
    const status = rows.reduce(
      (b, r) => (STATUS_RANK[r.status] > STATUS_RANK[b] ? r.status : b),
      keep.status,
    );
    const djStatus = rows.reduce(
      (b, r) => (DJ_RANK[r.djStatus] > DJ_RANK[b] ? r.djStatus : b),
      keep.djStatus,
    );

    await tx
      .update(songRequests)
      .set({ dedication, status, djStatus })
      .where(eq(songRequests.id, keep.id));
    await tx.delete(songRequests).where(inArray(songRequests.id, otherIds));
    return true;
  });
}

/** Merges the selected requests into one. */
export async function mergeSongs(rawIds: unknown): Promise<Result> {
  await requireAdmin();
  const ids = songIdsSchema.safeParse(rawIds);
  if (!ids.success || ids.data.length < 2) return { ok: false };
  const ok = await merge(ids.data);
  revalidate();
  return { ok };
}

/** Merges every request sharing this one's duplicate key. */
export async function mergeDuplicatesOf(rawId: unknown): Promise<Result> {
  await requireAdmin();
  const id = songIdSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const ids = await duplicateIdsOf(id.data);
  if (ids.length < 2) return { ok: false };
  const ok = await merge(ids);
  revalidate();
  return { ok };
}

/** The couple adds a song: must-play, a phoned-in wish, a do-not-play. */
export async function addAdminSong(input: unknown): Promise<FormResult> {
  await requireAdmin();
  const parsed = adminSongSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fields: fieldErrors(parsed.error) };
  const { kind, title, artist, link, dedication, requesterName } = parsed.data;
  await db.insert(songRequests).values({
    source: "admin",
    kind,
    title,
    artist,
    linkPlatform: link?.platform ?? null,
    linkId: link?.id ?? null,
    dedication,
    requesterName,
    status: "approved",
    normalizedKey: songKey(title, artist),
  });
  revalidate();
  return { ok: true };
}

/** Fixes a request (typos, wrong artist, a better link). */
export async function updateSong(input: unknown): Promise<FormResult> {
  await requireAdmin();
  const parsed = adminSongUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fields: fieldErrors(parsed.error) };
  const { id, kind, title, artist, link, dedication, requesterName } =
    parsed.data;
  await db
    .update(songRequests)
    .set({
      kind,
      title,
      artist,
      linkPlatform: link?.platform ?? null,
      linkId: link?.id ?? null,
      dedication,
      requesterName,
      normalizedKey: songKey(title, artist),
    })
    .where(eq(songRequests.id, id));
  revalidate();
  return { ok: true };
}

/** Creates or updates a key moment (new ones go to the end). */
export async function saveMoment(input: unknown): Promise<FormResult> {
  await requireAdmin();
  const parsed = momentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fields: fieldErrors(parsed.error) };
  const { id, link, ...rest } = parsed.data;
  const values = {
    ...rest,
    linkPlatform: link?.platform ?? null,
    linkId: link?.id ?? null,
  };
  if (id) {
    await db.update(musicMoments).set(values).where(eq(musicMoments.id, id));
  } else {
    const [last] = await db
      .select({
        max: sql<number>`coalesce(max(${musicMoments.position}), -1)`.mapWith(
          Number,
        ),
      })
      .from(musicMoments);
    await db
      .insert(musicMoments)
      .values({ ...values, position: (last?.max ?? -1) + 1 });
  }
  revalidate();
  return { ok: true };
}

export async function deleteMoment(rawId: unknown): Promise<Result> {
  await requireAdmin();
  const id = songIdSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const rows = await db
    .delete(musicMoments)
    .where(eq(musicMoments.id, id.data))
    .returning({ id: musicMoments.id });
  revalidate();
  return { ok: rows.length > 0 };
}

/** Swaps a moment with its neighbour (renumbering positions 0..n-1). */
export async function moveMoment(
  rawId: unknown,
  direction: unknown,
): Promise<Result> {
  await requireAdmin();
  const id = songIdSchema.safeParse(rawId);
  if (!id.success || (direction !== "up" && direction !== "down")) {
    return { ok: false };
  }
  const ok = await db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: musicMoments.id })
      .from(musicMoments)
      .orderBy(asc(musicMoments.position), asc(musicMoments.createdAt))
      .for("update");
    const i = rows.findIndex((r) => r.id === id.data);
    const j = direction === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= rows.length) return false;
    [rows[i], rows[j]] = [rows[j]!, rows[i]!];
    for (const [position, r] of rows.entries()) {
      await tx
        .update(musicMoments)
        .set({ position })
        .where(eq(musicMoments.id, r.id));
    }
    return true;
  });
  revalidate();
  return { ok };
}

/** Creates (or regenerates, revoking the old one) the read-only DJ link. */
export async function regenerateDjLink(): Promise<Result> {
  await requireAdmin();
  await db
    .update(settings)
    .set({ djShareToken: generateToken() })
    .where(eq(settings.id, 1));
  revalidatePath("/admin/muzyka", "layout");
  return { ok: true };
}

/** Turns the DJ link off: /dj/[token] stops working. */
export async function disableDjLink(): Promise<Result> {
  await requireAdmin();
  await db
    .update(settings)
    .set({ djShareToken: null })
    .where(and(eq(settings.id, 1), isNotNull(settings.djShareToken)));
  revalidatePath("/admin/muzyka", "layout");
  return { ok: true };
}
