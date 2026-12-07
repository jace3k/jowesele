import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { photos } from "@/db/schema";
import {
  galleryScope,
  getAdminViewer,
  getPhotoSettings,
  getPhotoViewer,
} from "@/lib/photos/viewer";
import { resolveUploadPath } from "@/lib/storage";

const FILE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.webp$/;

/**
 * GET /media/(display|thumbs)/{yyyy}/{id}.webp — derived images only
 * (originals are admin-only via /admin/zdjecia). The file name is the photo
 * id, so every request is checked against its row and the viewer's access.
 * `?download=1` asks the browser to save the file.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/media/[...path]">,
) {
  const parts = (await params).path;
  const [kind, year, file] = parts;
  const match = file ? FILE.exec(file) : null;
  if (
    parts.length !== 3 ||
    (kind !== "display" && kind !== "thumbs") ||
    !/^\d{4}$/.test(year ?? "") ||
    !match
  ) {
    return notFound();
  }
  const rel = parts.join("/");

  const viewer = (await getAdminViewer()) ?? (await getPhotoViewer());
  if (!viewer) return notFound();

  const row = await db.query.photos.findFirst({
    columns: {
      status: true,
      invitationId: true,
      displayPath: true,
      thumbPath: true,
    },
    where: eq(photos.id, match[1]!),
  });
  if (!row || (kind === "display" ? row.displayPath : row.thumbPath) !== rel) {
    return notFound();
  }

  if (viewer.kind !== "admin") {
    const scope = galleryScope(viewer, await getPhotoSettings());
    const own =
      viewer.kind === "invitation" && row.invitationId === viewer.invitationId;
    if (row.status !== "ready" || scope === "none") return notFound();
    if (scope === "own" && !own) return notFound();
  }

  const abs = resolveUploadPath(rel);
  if (!abs) return notFound();
  const info = await stat(abs).catch(() => null);
  if (!info?.isFile()) return notFound();

  const headers = new Headers({
    "Content-Type": "image/webp",
    "Content-Length": String(info.size),
    // File names are UUIDs and never rewritten with different content.
    "Cache-Control": "private, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  });
  if (new URL(request.url).searchParams.has("download")) {
    const name = `wesele-${path.parse(file!).name.slice(0, 8)}.webp`;
    headers.set("Content-Disposition", `attachment; filename="${name}"`);
  }
  return new Response(
    Readable.toWeb(createReadStream(abs)) as ReadableStream,
    { headers },
  );
}

function notFound() {
  return new Response("Not found", { status: 404 });
}
