import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  ilike,
  isNotNull,
  isNull,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import { guestbookEntries, guestbookHearts, invitations } from "@/db/schema";
import { warsawIsoDay } from "@/lib/dates";
import type { PhotoViewer } from "@/lib/photos/viewer";
import {
  EDIT_WINDOW_MS,
  type AdminGuestbookFilter,
  type GuestbookPrompt,
} from "@/lib/validation/guestbook";

export const WALL_PAGE_SIZE = 20;
export const ADMIN_PAGE_SIZE = 50;

const e = guestbookEntries;

const heartCount =
  sql<number>`(select count(*) from ${guestbookHearts} where ${guestbookHearts.entryId} = ${e.id})`.mapWith(
    Number,
  );

/** Not a time capsule, or one whose day has come. */
export function openNow(today: string): SQL {
  return or(isNull(e.sealedUntil), lte(e.sealedUntil, today))!;
}
function sealedNow(today: string): SQL {
  return and(isNotNull(e.sealedUntil), gt(e.sealedUntil, today))!;
}

export type WallEntry = {
  id: string;
  authorName: string;
  message: string;
  prompt: GuestbookPrompt | null;
  signature: string | null;
  pinned: boolean;
  coupleReply: string | null;
  createdAt: string;
  hearts: number;
  hearted: boolean;
};

export type WallPage = {
  entries: WallEntry[];
  page: number;
  hasMore: boolean;
  total: number;
};

/** Approved entries for the guest wall: pinned first, then newest. Capsules never show here. */
export async function getWallPage(
  viewer: PhotoViewer,
  page: number,
): Promise<WallPage> {
  const where = and(eq(e.status, "approved"), isNull(e.sealedUntil));
  const hearted =
    viewer.kind === "invitation"
      ? sql<boolean>`exists(select 1 from ${guestbookHearts} where ${guestbookHearts.entryId} = ${e.id} and ${guestbookHearts.invitationId} = ${viewer.invitationId})`
      : sql<boolean>`false`;

  const [rows, [totals]] = await Promise.all([
    db
      .select({
        id: e.id,
        authorName: e.authorName,
        message: e.message,
        prompt: e.prompt,
        signature: e.signature,
        pinned: e.pinned,
        coupleReply: e.coupleReply,
        createdAt: e.createdAt,
        hearts: heartCount,
        hearted,
      })
      .from(e)
      .where(where)
      .orderBy(desc(e.pinned), desc(e.createdAt), desc(e.id))
      .limit(WALL_PAGE_SIZE + 1)
      .offset((page - 1) * WALL_PAGE_SIZE),
    db.select({ n: count() }).from(e).where(where),
  ]);

  return {
    entries: rows.slice(0, WALL_PAGE_SIZE).map((r) => ({
      ...r,
      prompt: r.prompt as GuestbookPrompt | null,
      createdAt: r.createdAt.toISOString(),
      hearted: Boolean(r.hearted),
    })),
    page,
    hasMore: rows.length > WALL_PAGE_SIZE,
    total: totals?.n ?? 0,
  };
}

export type OwnEntry = {
  id: string;
  authorName: string;
  message: string;
  prompt: GuestbookPrompt | null;
  signature: string | null;
  status: "pending" | "approved" | "hidden";
  sealedUntil: string | null;
  coupleReply: string | null;
  createdAt: string;
  editable: boolean;
};

export function isEditable(
  row: { status: string; createdAt: Date },
  now = Date.now(),
): boolean {
  return (
    row.status === "pending" || now - row.createdAt.getTime() < EDIT_WINDOW_MS
  );
}

/** A household's own entries, newest first, with their moderation status. */
export async function getOwnEntries(invitationId: string): Promise<OwnEntry[]> {
  const rows = await db
    .select({
      id: e.id,
      authorName: e.authorName,
      message: e.message,
      prompt: e.prompt,
      signature: e.signature,
      status: e.status,
      sealedUntil: e.sealedUntil,
      coupleReply: e.coupleReply,
      createdAt: e.createdAt,
    })
    .from(e)
    .where(eq(e.invitationId, invitationId))
    .orderBy(desc(e.createdAt));
  const now = Date.now();
  return rows.map((r) => ({
    ...r,
    prompt: r.prompt as GuestbookPrompt | null,
    createdAt: r.createdAt.toISOString(),
    editable: isEditable(r, now),
  }));
}

export async function countOwnEntries(invitationId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(e)
    .where(eq(e.invitationId, invitationId));
  return row?.n ?? 0;
}

export type AdminEntry = {
  id: string;
  source: "invitation" | "table" | "admin";
  invitationId: string | null;
  invitationName: string | null;
  authorName: string;
  /** Null while the time capsule is still sealed. */
  message: string | null;
  prompt: GuestbookPrompt | null;
  signature: string | null;
  status: "pending" | "approved" | "hidden";
  flagged: boolean;
  pinned: boolean;
  coupleReply: string | null;
  sealedUntil: string | null;
  sealed: boolean;
  createdAt: string;
  hearts: number;
};

export type AdminGuestbookStats = {
  pending: number;
  approved: number;
  hidden: number;
  sealed: number;
  flagged: number;
  hearts: number;
};

export async function getAdminEntries(
  filter: AdminGuestbookFilter,
  q: string,
  page: number,
): Promise<{
  entries: AdminEntry[];
  stats: AdminGuestbookStats;
  pages: number;
}> {
  const today = warsawIsoDay(new Date());
  const open = openNow(today);
  const byFilter: Record<AdminGuestbookFilter, SQL | undefined> = {
    pending: and(eq(e.status, "pending"), open),
    approved: and(eq(e.status, "approved"), open),
    hidden: and(eq(e.status, "hidden"), open),
    sealed: sealedNow(today),
    all: undefined,
  };
  const term = q.trim().replace(/[%_\\]/g, (c) => `\\${c}`);
  const search = term
    ? or(
        ilike(e.authorName, `%${term}%`),
        and(open, ilike(e.message, `%${term}%`)),
        ilike(invitations.displayName, `%${term}%`),
      )
    : undefined;
  const where = and(byFilter[filter], search);

  const [rows, statusRows, [sealedRow], [heartsRow], [filtered]] =
    await Promise.all([
      db
        .select({
          id: e.id,
          source: e.source,
          invitationId: e.invitationId,
          invitationName: invitations.displayName,
          authorName: e.authorName,
          message: e.message,
          prompt: e.prompt,
          signature: e.signature,
          status: e.status,
          flagged: e.flagged,
          pinned: e.pinned,
          coupleReply: e.coupleReply,
          sealedUntil: e.sealedUntil,
          createdAt: e.createdAt,
          hearts: heartCount,
        })
        .from(e)
        .leftJoin(invitations, eq(invitations.id, e.invitationId))
        .where(where)
        .orderBy(desc(e.createdAt), desc(e.id))
        .limit(ADMIN_PAGE_SIZE)
        .offset((page - 1) * ADMIN_PAGE_SIZE),
      db
        .select({
          status: e.status,
          n: count(),
          flagged: sql<number>`count(*) filter (where ${e.flagged})`.mapWith(
            Number,
          ),
        })
        .from(e)
        .where(open)
        .groupBy(e.status),
      db.select({ n: count() }).from(e).where(sealedNow(today)),
      db.select({ n: count() }).from(guestbookHearts),
      db
        .select({ n: count() })
        .from(e)
        .leftJoin(invitations, eq(invitations.id, e.invitationId))
        .where(where),
    ]);

  const stats: AdminGuestbookStats = {
    pending: 0,
    approved: 0,
    hidden: 0,
    sealed: sealedRow?.n ?? 0,
    flagged: 0,
    hearts: heartsRow?.n ?? 0,
  };
  for (const r of statusRows) {
    stats[r.status] = r.n;
    if (r.status === "pending") stats.flagged = r.flagged;
  }

  return {
    entries: rows.map((r) => {
      const sealed = r.sealedUntil !== null && r.sealedUntil > today;
      return {
        ...r,
        prompt: r.prompt as GuestbookPrompt | null,
        message: sealed ? null : r.message,
        signature: sealed ? null : r.signature,
        sealed,
        createdAt: r.createdAt.toISOString(),
      };
    }),
    stats,
    pages: Math.max(1, Math.ceil((filtered?.n ?? 0) / ADMIN_PAGE_SIZE)),
  };
}

export type KeepsakeEntry = {
  id: string;
  authorName: string;
  message: string;
  prompt: GuestbookPrompt | null;
  signature: string | null;
  pinned: boolean;
  coupleReply: string | null;
  createdAt: Date;
};

/**
 * Approved entries whose capsule (if any) is open: for the printable keepsake
 * (pinned first, then oldest first) and the live wall (newest first).
 */
export async function getApprovedEntries(
  order: "keepsake" | "newest",
  limit?: number,
): Promise<KeepsakeEntry[]> {
  const today = warsawIsoDay(new Date());
  const query = db
    .select({
      id: e.id,
      authorName: e.authorName,
      message: e.message,
      prompt: e.prompt,
      signature: e.signature,
      pinned: e.pinned,
      coupleReply: e.coupleReply,
      createdAt: e.createdAt,
    })
    .from(e)
    .where(and(eq(e.status, "approved"), openNow(today)))
    .orderBy(
      ...(order === "keepsake"
        ? [desc(e.pinned), asc(e.createdAt)]
        : [desc(e.createdAt)]),
    );
  const rows = limit ? await query.limit(limit) : await query;
  return rows.map((r) => ({
    ...r,
    prompt: r.prompt as GuestbookPrompt | null,
  }));
}

/** Every entry for the CSV export, oldest first; sealed capsules stay sealed. */
export async function getEntriesForExport() {
  const today = warsawIsoDay(new Date());
  const rows = await db
    .select({
      createdAt: e.createdAt,
      authorName: e.authorName,
      invitationName: invitations.displayName,
      source: e.source,
      status: e.status,
      prompt: e.prompt,
      message: e.message,
      coupleReply: e.coupleReply,
      pinned: e.pinned,
      flagged: e.flagged,
      sealedUntil: e.sealedUntil,
      hearts: heartCount,
    })
    .from(e)
    .leftJoin(invitations, eq(invitations.id, e.invitationId))
    .orderBy(asc(e.createdAt));
  return rows.map((r) => ({
    ...r,
    sealed: r.sealedUntil !== null && r.sealedUntil > today,
  }));
}
