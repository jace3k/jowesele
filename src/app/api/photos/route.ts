import { createWriteStream } from "node:fs";
import { mkdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";
import busboy from "busboy";
import { eq } from "drizzle-orm";
import { fileTypeFromFile } from "file-type";
import { db } from "@/db";
import { photos } from "@/db/schema";
import { enqueue } from "@/jobs/boss";
import { env } from "@/lib/env";
import {
  canUpload,
  getPhotoSettings,
  getPhotoViewer,
} from "@/lib/photos/viewer";
import { clientIp, consume } from "@/lib/rate-limit";
import { newOriginalRelPath, resolveUploadPath } from "@/lib/storage";
import {
  isPhotoMime,
  PHOTO_TYPES,
  uploaderNameSchema,
} from "@/lib/validation/photos";

/**
 * POST /api/photos — one photo per request, multipart/form-data with an
 * optional `name` field (table-QR caption) before the `file` field.
 * Responds 201 { id }; the worker then builds the WebP derivatives.
 */
export async function POST(request: Request) {
  // Route handlers get no automatic CSRF protection.
  if (request.headers.get("origin") !== new URL(env.APP_URL).origin) {
    return error("origin", 403);
  }

  const viewer = await getPhotoViewer();
  if (!viewer) return error("unauthorized", 401);
  if (!canUpload(viewer, await getPhotoSettings())) {
    return error("disabled", 403);
  }

  if (viewer.kind !== "admin") {
    const limit =
      viewer.kind === "invitation"
        ? await consume("photoUpload", viewer.invitationId)
        : await consume("photoUploadTable", clientIp(request.headers));
    if (!limit.ok) {
      return Response.json(
        { error: "rate_limited", retryAfterS: limit.retryAfterS },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterS) } },
      );
    }
  }

  const maxBytes = env.MAX_UPLOAD_MB * 1024 * 1024;
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes + 64 * 1024) return error("too_large", 413);
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.startsWith("multipart/form-data") || !request.body) {
    return error("bad_request", 400);
  }

  const { id, rel: partRel } = newOriginalRelPath("part");
  const partAbs = resolveUploadPath(partRel);
  if (!partAbs) return error("bad_request", 400);
  await mkdir(path.dirname(partAbs), { recursive: true });

  let finalAbs: string | null = null;
  try {
    let name: string | undefined;
    let gotFile = false;
    let truncated = false;
    let size = 0;
    let written: Promise<void> = Promise.resolve();

    const bb = busboy({
      headers: { "content-type": contentType },
      limits: { files: 1, fileSize: maxBytes, fields: 4, fieldSize: 1024 },
    });
    bb.on("field", (field, value) => {
      if (field === "name") name = value;
    });
    bb.on("file", (_field, stream) => {
      if (gotFile) return void stream.resume();
      gotFile = true;
      stream.on("data", (chunk: Buffer) => (size += chunk.length));
      stream.on("limit", () => (truncated = true));
      written = pipeline(stream, createWriteStream(partAbs));
    });
    await pipeline(
      Readable.fromWeb(request.body as WebReadableStream<Uint8Array>),
      bb,
    );
    await written;

    if (!gotFile || size === 0) return error("bad_request", 400);
    if (truncated) return error("too_large", 413);

    // Trust the bytes, not the file name or the browser's MIME type.
    const type = await fileTypeFromFile(partAbs);
    if (!type || !isPhotoMime(type.mime)) return error("invalid_type", 415);

    const originalPath = partRel.replace(
      /\.part$/,
      `.${PHOTO_TYPES[type.mime]}`,
    );
    finalAbs = resolveUploadPath(originalPath);
    if (!finalAbs) return error("bad_request", 400);
    await rename(partAbs, finalAbs);

    const caption = uploaderNameSchema.safeParse(name ?? "");
    await db.insert(photos).values({
      id,
      invitationId: viewer.kind === "invitation" ? viewer.invitationId : null,
      // Invitation uploads show the household's current display name instead.
      uploaderName:
        viewer.kind === "admin"
          ? viewer.name
          : viewer.kind === "table" && caption.success
            ? caption.data
            : null,
      originalPath,
      mime: type.mime,
      sizeBytes: size,
    });

    try {
      await enqueue("photo.process", { photoId: id });
    } catch (e) {
      console.error("[photos] enqueue failed", e);
      await db
        .update(photos)
        .set({ status: "failed", error: "enqueue failed" })
        .where(eq(photos.id, id));
    }
    return Response.json({ id }, { status: 201 });
  } catch (e) {
    console.error("[photos] upload failed", e);
    if (finalAbs) await rm(finalAbs, { force: true });
    return error("upload_failed", 400);
  } finally {
    await rm(partAbs, { force: true });
  }
}

function error(code: string, status: number) {
  return Response.json({ error: code }, { status });
}
