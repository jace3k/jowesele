import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { invitations, photos } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { originalDownloadName } from "@/lib/photos/download-name";
import { resolveUploadPath } from "@/lib/storage";
import { photoIdSchema } from "@/lib/validation/photos";

/** GET /admin/zdjecia/oryginal/[id] — one original as uploaded (EXIF intact). */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/admin/zdjecia/oryginal/[id]">,
) {
  await requireAdmin();
  const id = photoIdSchema.safeParse((await ctx.params).id);
  if (!id.success) return new Response(null, { status: 404 });

  const [row] = await db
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
    .where(eq(photos.id, id.data));
  const abs = row ? resolveUploadPath(row.originalPath) : null;
  const info = abs ? await stat(abs).catch(() => null) : null;
  if (!row || !abs || !info?.isFile()) {
    return new Response(null, { status: 404 });
  }

  const name = originalDownloadName({
    ...row,
    uploader: row.uploaderName ?? row.invitationName,
  });
  return new Response(Readable.toWeb(createReadStream(abs)) as ReadableStream, {
    headers: {
      "Content-Type": row.mime,
      "Content-Length": String(info.size),
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
