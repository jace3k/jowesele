import { access } from "node:fs/promises";
import { Readable } from "node:stream";
import { ZipArchive } from "archiver";
import { requireAdmin } from "@/lib/auth/session";
import { warsawIsoDay } from "@/lib/dates";
import { originalDownloadName } from "@/lib/photos/download-name";
import { getPhotosForZip } from "@/lib/photos/queries";
import { resolveUploadPath } from "@/lib/storage";
import { zipScopeSchema } from "@/lib/validation/photos";

const exists = (abs: string) =>
  access(abs).then(
    () => true,
    () => false,
  );

/**
 * GET /admin/zdjecia/zip?scope=visible|all — every original (EXIF intact) as
 * one streamed ZIP. Store mode: photos are already compressed, and zipping
 * gigabytes on a small VPS should cost I/O, not CPU.
 */
export async function GET(request: Request) {
  await requireAdmin();
  const scope = zipScopeSchema.parse(
    new URL(request.url).searchParams.get("scope"),
  );
  const rows = await getPhotosForZip(scope);

  const zip = new ZipArchive({ store: true });
  zip.on("warning", (e) => console.warn("[photos/zip]", e));
  zip.on("error", (e) => console.error("[photos/zip]", e));

  for (const row of rows) {
    const abs = resolveUploadPath(row.originalPath);
    if (!abs || !(await exists(abs))) continue;
    zip.file(abs, {
      name: originalDownloadName({
        ...row,
        uploader: row.uploaderName ?? row.invitationName,
      }),
      date: row.createdAt,
    });
  }
  void zip.finalize();

  const name = `zdjecia-wesele-${warsawIsoDay(new Date())}${scope === "all" ? "-wszystkie" : ""}.zip`;
  return new Response(Readable.toWeb(zip) as ReadableStream, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
