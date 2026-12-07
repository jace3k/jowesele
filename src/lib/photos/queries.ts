import "server-only";
import {
  and,
  count,
  desc,
  eq,
  inArray,
  lt,
  or,
  sum,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import { invitations, photos } from "@/db/schema";
import type { AdminPhotoFilter, GalleryCursor } from "@/lib/validation/photos";
import { mediaUrl } from "./files";
import type { GalleryScope, PhotoViewer } from "./viewer";

export const GALLERY_PAGE_SIZE = 48;
export const ADMIN_PAGE_SIZE = 120;

/** One tile as the client components see it (no filesystem paths). */
export type GalleryPhoto = {
  id: string;
  status: "processing" | "ready" | "failed" | "hidden";
  thumbUrl: string | null;
  displayUrl: string | null;
  width: number | null;
  height: number | null;
  uploader: string | null;
  createdAt: string;
  /** The viewer's invitation uploaded it (guest may delete it). */
  own: boolean;
};

const columns = {
  id: photos.id,
  status: photos.status,
  displayPath: photos.displayPath,
  thumbPath: photos.thumbPath,
  width: photos.width,
  height: photos.height,
  uploaderName: photos.uploaderName,
  invitationId: photos.invitationId,
  invitationName: invitations.displayName,
  createdAt: photos.createdAt,
};

type Row = {
  id: string;
  status: GalleryPhoto["status"];
  displayPath: string | null;
  thumbPath: string | null;
  width: number | null;
  height: number | null;
  uploaderName: string | null;
  invitationId: string | null;
  invitationName: string | null;
  createdAt: Date;
};

function toGalleryPhoto(r: Row, viewer: PhotoViewer): GalleryPhoto {
  return {
    id: r.id,
    status: r.status,
    thumbUrl: mediaUrl(r.thumbPath),
    displayUrl: mediaUrl(r.displayPath),
    width: r.width,
    height: r.height,
    uploader: r.uploaderName ?? r.invitationName,
    createdAt: r.createdAt.toISOString(),
    own: viewer.kind === "invitation" && r.invitationId === viewer.invitationId,
  };
}

export type GalleryPage = {
  photos: GalleryPhoto[];
  next: GalleryCursor | null;
  total: number;
};

/**
 * Guest gallery, newest first: ready photos within the viewer's scope, plus the
 * viewer's own photos still processing (shown as placeholders).
 */
export async function getGalleryPage(
  viewer: PhotoViewer,
  scope: GalleryScope,
  cursor: GalleryCursor | null,
): Promise<GalleryPage> {
  if (scope === "none") return { photos: [], next: null, total: 0 };

  const own =
    viewer.kind === "invitation"
      ? eq(photos.invitationId, viewer.invitationId)
      : undefined;
  const ready = eq(photos.status, "ready");
  const visible: SQL | undefined =
    scope === "own"
      ? and(own, inArray(photos.status, ["ready", "processing"]))
      : own
        ? or(ready, and(own, eq(photos.status, "processing")))
        : ready;

  const after = cursor
    ? or(
        lt(photos.createdAt, new Date(cursor.createdAt)),
        and(
          eq(photos.createdAt, new Date(cursor.createdAt)),
          lt(photos.id, cursor.id),
        ),
      )
    : undefined;

  const [rows, [totals]] = await Promise.all([
    db
      .select(columns)
      .from(photos)
      .leftJoin(invitations, eq(invitations.id, photos.invitationId))
      .where(and(visible, after))
      .orderBy(desc(photos.createdAt), desc(photos.id))
      .limit(GALLERY_PAGE_SIZE + 1),
    db
      .select({ n: count() })
      .from(photos)
      .where(scope === "own" ? and(own, ready) : ready),
  ]);

  const page = rows.slice(0, GALLERY_PAGE_SIZE);
  const last = page.at(-1);
  return {
    photos: page.map((r) => toGalleryPhoto(r, viewer)),
    next:
      rows.length > GALLERY_PAGE_SIZE && last
        ? { createdAt: last.createdAt.toISOString(), id: last.id }
        : null,
    total: totals?.n ?? 0,
  };
}

export type AdminPhotoStats = {
  ready: number;
  hidden: number;
  processing: number;
  failed: number;
  bytes: number;
};

const filterWhere: Record<AdminPhotoFilter, SQL | undefined> = {
  visible: eq(photos.status, "ready"),
  hidden: eq(photos.status, "hidden"),
  issues: inArray(photos.status, ["processing", "failed"]),
  all: undefined,
};

export type AdminPhoto = GalleryPhoto & {
  mime: string;
  sizeBytes: number;
  error: string | null;
};

export async function getAdminPhotos(
  filter: AdminPhotoFilter,
  page: number,
): Promise<{ photos: AdminPhoto[]; stats: AdminPhotoStats; pages: number }> {
  const viewer: PhotoViewer = { kind: "admin", name: "" };
  const where = filterWhere[filter];

  const [rows, statusRows, [filtered]] = await Promise.all([
    db
      .select({
        ...columns,
        mime: photos.mime,
        sizeBytes: photos.sizeBytes,
        error: photos.error,
      })
      .from(photos)
      .leftJoin(invitations, eq(invitations.id, photos.invitationId))
      .where(where)
      .orderBy(desc(photos.createdAt), desc(photos.id))
      .limit(ADMIN_PAGE_SIZE)
      .offset((page - 1) * ADMIN_PAGE_SIZE),
    db
      .select({
        status: photos.status,
        n: count(),
        bytes: sum(photos.sizeBytes).mapWith(Number),
      })
      .from(photos)
      .groupBy(photos.status),
    db.select({ n: count() }).from(photos).where(where),
  ]);

  const stats: AdminPhotoStats = {
    ready: 0,
    hidden: 0,
    processing: 0,
    failed: 0,
    bytes: 0,
  };
  for (const r of statusRows) {
    stats[r.status] = r.n;
    stats.bytes += r.bytes ?? 0;
  }

  return {
    photos: rows.map((r) => ({
      ...toGalleryPhoto(r, viewer),
      mime: r.mime,
      sizeBytes: r.sizeBytes,
      error: r.error,
    })),
    stats,
    pages: Math.max(1, Math.ceil((filtered?.n ?? 0) / ADMIN_PAGE_SIZE)),
  };
}

/** Rows for the ZIP download, oldest first (reads like the day went). */
export async function getPhotosForZip(scope: "visible" | "all") {
  return db
    .select({
      id: photos.id,
      originalPath: photos.originalPath,
      mime: photos.mime,
      createdAt: photos.createdAt,
      uploaderName: photos.uploaderName,
      invitationName: invitations.displayName,
    })
    .from(photos)
    .leftJoin(invitations, eq(invitations.id, photos.invitationId))
    .where(scope === "visible" ? eq(photos.status, "ready") : undefined)
    .orderBy(photos.createdAt, photos.id);
}
