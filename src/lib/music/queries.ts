import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import {
  invitations,
  musicMoments,
  settings,
  songRequests,
  songVotes,
} from "@/db/schema";
import type { PhotoViewer } from "@/lib/photos/viewer";
import { linkOf, type SongPlatform } from "@/lib/music/links";
import type {
  AdminSongFilter,
  AdminSongSort,
  DjStatus,
  SongKind,
} from "@/lib/validation/music";

export const LIST_PAGE_SIZE = 25;
export const ADMIN_PAGE_SIZE = 60;

const r = songRequests;

const voteCount =
  sql<number>`(select count(*) from ${songVotes} where ${songVotes.requestId} = ${r.id})`.mapWith(
    Number,
  );

/** Rows sharing the duplicate key (the row itself included). */
const dupCount =
  sql<number>`(select count(*) from ${songRequests} as d where d.normalized_key = ${r.normalizedKey} and d.normalized_key <> '|')`.mapWith(
    Number,
  );

/** Requester as shown to others: the name they typed, else the household. */
const requesterLabel = sql<
  string | null
>`coalesce(${r.requesterName}, ${invitations.displayName})`;

export type ListSong = {
  id: string;
  title: string;
  artist: string | null;
  link: string | null;
  dedication: string | null;
  requester: string | null;
  djStatus: DjStatus;
  votes: number;
  voted: boolean;
  mine: boolean;
  createdAt: string;
};

export type ListPage = {
  songs: ListSong[];
  page: number;
  hasMore: boolean;
  total: number;
};

export type GuestSort = "popular" | "newest";

/** Approved guest requests (not rejected by the DJ), most voted first. */
export async function getListPage(
  viewer: PhotoViewer,
  page: number,
  sort: GuestSort,
): Promise<ListPage> {
  const where = and(
    eq(r.status, "approved"),
    eq(r.kind, "request"),
    ne(r.djStatus, "rejected"),
  );
  const invitationId =
    viewer.kind === "invitation" ? viewer.invitationId : null;
  const voted = invitationId
    ? sql<boolean>`exists(select 1 from ${songVotes} where ${songVotes.requestId} = ${r.id} and ${songVotes.invitationId} = ${invitationId})`
    : sql<boolean>`false`;

  const [rows, [totals]] = await Promise.all([
    db
      .select({
        id: r.id,
        title: r.title,
        artist: r.artist,
        linkPlatform: r.linkPlatform,
        linkId: r.linkId,
        dedication: r.dedication,
        requester: requesterLabel,
        djStatus: r.djStatus,
        invitationId: r.invitationId,
        createdAt: r.createdAt,
        votes: voteCount,
        voted,
      })
      .from(r)
      .leftJoin(invitations, eq(invitations.id, r.invitationId))
      .where(where)
      .orderBy(
        ...(sort === "popular"
          ? [desc(voteCount), desc(r.createdAt)]
          : [desc(r.createdAt)]),
        desc(r.id),
      )
      .limit(LIST_PAGE_SIZE + 1)
      .offset((page - 1) * LIST_PAGE_SIZE),
    db.select({ n: count() }).from(r).where(where),
  ]);

  return {
    songs: rows.slice(0, LIST_PAGE_SIZE).map((s) => ({
      id: s.id,
      title: s.title,
      artist: s.artist,
      link: linkOf(s),
      dedication: s.dedication,
      requester: s.requester,
      djStatus: s.djStatus,
      votes: s.votes,
      voted: Boolean(s.voted),
      mine: invitationId !== null && s.invitationId === invitationId,
      createdAt: s.createdAt.toISOString(),
    })),
    page,
    hasMore: rows.length > LIST_PAGE_SIZE,
    total: totals?.n ?? 0,
  };
}

export type OwnSong = {
  id: string;
  kind: SongKind;
  title: string;
  artist: string | null;
  link: string | null;
  dedication: string | null;
  status: "pending" | "approved" | "hidden";
  djStatus: DjStatus;
  votes: number;
  deletable: boolean;
};

/** A household's own requests, newest first. */
export async function getOwnSongs(invitationId: string): Promise<OwnSong[]> {
  const rows = await db
    .select({
      id: r.id,
      kind: r.kind,
      title: r.title,
      artist: r.artist,
      linkPlatform: r.linkPlatform,
      linkId: r.linkId,
      dedication: r.dedication,
      status: r.status,
      djStatus: r.djStatus,
      votes: voteCount,
    })
    .from(r)
    .where(eq(r.invitationId, invitationId))
    .orderBy(desc(r.createdAt));
  return rows.map((s) => ({
    id: s.id,
    kind: s.kind,
    title: s.title,
    artist: s.artist,
    link: linkOf(s),
    dedication: s.dedication,
    status: s.status,
    djStatus: s.djStatus,
    votes: s.votes,
    deletable: s.djStatus === "new",
  }));
}

export async function countOwnSongs(invitationId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(r)
    .where(eq(r.invitationId, invitationId));
  return row?.n ?? 0;
}

export type Moment = {
  id: string;
  position: number;
  label: string;
  title: string | null;
  artist: string | null;
  linkPlatform: SongPlatform | null;
  linkId: string | null;
  link: string | null;
  note: string | null;
  surprise: boolean;
};

export async function getMoments(): Promise<Moment[]> {
  const rows = await db
    .select()
    .from(musicMoments)
    .orderBy(asc(musicMoments.position), asc(musicMoments.createdAt));
  return rows.map((m) => ({
    id: m.id,
    position: m.position,
    label: m.label,
    title: m.title,
    artist: m.artist,
    linkPlatform: m.linkPlatform,
    linkId: m.linkId,
    link: linkOf(m),
    note: m.note,
    surprise: m.surprise,
  }));
}

/** Guests never see the song of a surprise moment. */
export function guestMoments(moments: Moment[]): Moment[] {
  return moments.map((m) =>
    m.surprise
      ? {
          ...m,
          title: null,
          artist: null,
          linkPlatform: null,
          linkId: null,
          link: null,
        }
      : m,
  );
}

export type AdminSong = {
  id: string;
  kind: SongKind;
  source: "invitation" | "table" | "admin";
  title: string;
  artist: string | null;
  linkPlatform: SongPlatform | null;
  linkId: string | null;
  link: string | null;
  dedication: string | null;
  requesterName: string | null;
  invitationId: string | null;
  invitationName: string | null;
  status: "pending" | "approved" | "hidden";
  djStatus: DjStatus;
  flagged: boolean;
  normalizedKey: string;
  votes: number;
  duplicates: number;
  createdAt: string;
};

export type AdminSongStats = {
  pending: number;
  approved: number;
  hidden: number;
  duplicates: number;
  flagged: number;
  planned: number;
  played: number;
  rejected: number;
  mustPlay: number;
  doNotPlay: number;
  votes: number;
};

export type AdminSongQuery = {
  filter: AdminSongFilter;
  kind: SongKind | "all";
  dj: DjStatus | "all";
  sort: AdminSongSort;
  q: string;
  page: number;
};

export async function getAdminSongs(query: AdminSongQuery): Promise<{
  songs: AdminSong[];
  stats: AdminSongStats;
  pages: number;
}> {
  const { filter, kind, dj, sort, q, page } = query;
  const isDup = sql`${dupCount} > 1`;
  const byFilter: Record<AdminSongFilter, SQL | undefined> = {
    pending: eq(r.status, "pending"),
    approved: eq(r.status, "approved"),
    hidden: eq(r.status, "hidden"),
    duplicates: isDup,
    all: undefined,
  };
  const term = q.trim().replace(/[%_\\]/g, (c) => `\\${c}`);
  const search = term
    ? or(
        ilike(r.title, `%${term}%`),
        ilike(r.artist, `%${term}%`),
        ilike(r.requesterName, `%${term}%`),
        ilike(r.dedication, `%${term}%`),
        ilike(invitations.displayName, `%${term}%`),
      )
    : undefined;
  const where = and(
    byFilter[filter],
    kind === "all" ? undefined : eq(r.kind, kind),
    dj === "all" ? undefined : eq(r.djStatus, dj),
    search,
  );
  const order =
    filter === "duplicates"
      ? [asc(r.normalizedKey), desc(voteCount), asc(r.createdAt)]
      : sort === "votes"
        ? [desc(voteCount), desc(r.createdAt)]
        : sort === "title"
          ? [asc(sql`lower(${r.title})`), asc(sql`lower(${r.artist})`)]
          : [desc(r.createdAt)];

  const [rows, [stats], [votesRow], [filtered]] = await Promise.all([
    db
      .select({
        id: r.id,
        kind: r.kind,
        source: r.source,
        title: r.title,
        artist: r.artist,
        linkPlatform: r.linkPlatform,
        linkId: r.linkId,
        dedication: r.dedication,
        requesterName: r.requesterName,
        invitationId: r.invitationId,
        invitationName: invitations.displayName,
        status: r.status,
        djStatus: r.djStatus,
        flagged: r.flagged,
        normalizedKey: r.normalizedKey,
        createdAt: r.createdAt,
        votes: voteCount,
        duplicates: dupCount,
      })
      .from(r)
      .leftJoin(invitations, eq(invitations.id, r.invitationId))
      .where(where)
      .orderBy(...order, desc(r.id))
      .limit(ADMIN_PAGE_SIZE)
      .offset((page - 1) * ADMIN_PAGE_SIZE),
    db
      .select({
        pending: sql<number>`count(*) filter (where ${r.status} = 'pending')`,
        approved: sql<number>`count(*) filter (where ${r.status} = 'approved')`,
        hidden: sql<number>`count(*) filter (where ${r.status} = 'hidden')`,
        duplicates: sql<number>`count(*) filter (where ${isDup})`,
        flagged: sql<number>`count(*) filter (where ${r.flagged} and ${r.status} = 'pending')`,
        planned: sql<number>`count(*) filter (where ${r.djStatus} = 'planned')`,
        played: sql<number>`count(*) filter (where ${r.djStatus} = 'played')`,
        rejected: sql<number>`count(*) filter (where ${r.djStatus} = 'rejected')`,
        mustPlay: sql<number>`count(*) filter (where ${r.kind} = 'must_play')`,
        doNotPlay: sql<number>`count(*) filter (where ${r.kind} = 'do_not_play')`,
      })
      .from(r),
    db.select({ n: count() }).from(songVotes),
    db
      .select({ n: count() })
      .from(r)
      .leftJoin(invitations, eq(invitations.id, r.invitationId))
      .where(where),
  ]);

  return {
    songs: rows.map((s) => ({
      ...s,
      link: linkOf(s),
      createdAt: s.createdAt.toISOString(),
    })),
    stats: {
      pending: Number(stats?.pending ?? 0),
      approved: Number(stats?.approved ?? 0),
      hidden: Number(stats?.hidden ?? 0),
      duplicates: Number(stats?.duplicates ?? 0),
      flagged: Number(stats?.flagged ?? 0),
      planned: Number(stats?.planned ?? 0),
      played: Number(stats?.played ?? 0),
      rejected: Number(stats?.rejected ?? 0),
      mustPlay: Number(stats?.mustPlay ?? 0),
      doNotPlay: Number(stats?.doNotPlay ?? 0),
      votes: votesRow?.n ?? 0,
    },
    pages: Math.max(1, Math.ceil((filtered?.n ?? 0) / ADMIN_PAGE_SIZE)),
  };
}

export type SheetSong = {
  id: string;
  kind: SongKind;
  title: string;
  artist: string | null;
  link: string | null;
  dedication: string | null;
  requester: string | null;
  djStatus: DjStatus;
  votes: number;
};

export type DjSheet = {
  coupleNames: string;
  weddingDate: string;
  moments: Moment[];
  mustPlay: SheetSong[];
  requests: SheetSong[];
  doNotPlay: SheetSong[];
};

/**
 * Everything the DJ needs, approved rows only: key moments (surprises
 * included), the couple's must-play list, guest requests by votes (rejected
 * ones left out) and do-not-play wishes.
 */
export async function getDjSheet(): Promise<DjSheet> {
  const [s, moments, rows] = await Promise.all([
    db.query.settings.findFirst({
      columns: { coupleNames: true, weddingDate: true },
      where: eq(settings.id, 1),
    }),
    getMoments(),
    db
      .select({
        id: r.id,
        kind: r.kind,
        title: r.title,
        artist: r.artist,
        linkPlatform: r.linkPlatform,
        linkId: r.linkId,
        dedication: r.dedication,
        requester: requesterLabel,
        djStatus: r.djStatus,
        votes: voteCount,
      })
      .from(r)
      .leftJoin(invitations, eq(invitations.id, r.invitationId))
      .where(eq(r.status, "approved"))
      .orderBy(desc(voteCount), asc(sql`lower(${r.title})`)),
  ]);
  const songs: SheetSong[] = rows.map((s) => ({
    id: s.id,
    kind: s.kind,
    title: s.title,
    artist: s.artist,
    link: linkOf(s),
    dedication: s.dedication,
    requester: s.requester,
    djStatus: s.djStatus,
    votes: s.votes,
  }));
  return {
    coupleNames: s?.coupleNames ?? "",
    weddingDate: s?.weddingDate ?? "",
    moments,
    mustPlay: songs.filter((x) => x.kind === "must_play"),
    requests: songs.filter(
      (x) => x.kind === "request" && x.djStatus !== "rejected",
    ),
    doNotPlay: songs.filter((x) => x.kind === "do_not_play"),
  };
}

/** Every request for the CSV export, by kind then votes. */
export async function getSongsForExport() {
  const rows = await db
    .select({
      kind: r.kind,
      title: r.title,
      artist: r.artist,
      linkPlatform: r.linkPlatform,
      linkId: r.linkId,
      votes: voteCount,
      status: r.status,
      djStatus: r.djStatus,
      dedication: r.dedication,
      requesterName: r.requesterName,
      invitationName: invitations.displayName,
      source: r.source,
      createdAt: r.createdAt,
    })
    .from(r)
    .leftJoin(invitations, eq(invitations.id, r.invitationId))
    .orderBy(asc(r.kind), desc(voteCount), asc(r.createdAt));
  return rows.map((s) => ({ ...s, link: linkOf(s) }));
}

/** Ids of every row sharing a duplicate key with the given row. */
export async function duplicateIdsOf(id: string): Promise<string[]> {
  const row = await db.query.songRequests.findFirst({
    columns: { normalizedKey: true },
    where: eq(r.id, id),
  });
  if (!row || row.normalizedKey === "|") return [];
  const rows = await db
    .select({ id: r.id })
    .from(r)
    .where(eq(r.normalizedKey, row.normalizedKey));
  return rows.map((x) => x.id);
}
