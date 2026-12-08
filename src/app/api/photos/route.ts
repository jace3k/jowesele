import { createWriteStream } from "node:fs";
import { mkdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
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
import {
  acquireUploadSlot,
  BUSY_RETRY_AFTER_S,
  hasRoomForUpload,
} from "@/lib/photos/upload-guard";
import { clientIp, consume, type RateLimitResult } from "@/lib/rate-limit";
import { newOriginalRelPath, resolveUploadPath } from "@/lib/storage";
import {
  isPhotoMime,
  PHOTO_TYPES,
  uploaderNameSchema,
} from "@/lib/validation/photos";

/** No bytes for this long → the upload is dropped and its slot freed. */
const IDLE_TIMEOUT_MS = 60_000;

/**
 * Request body chunks, failing when a phone stalls on bad venue Wi-Fi so it
 * can't hold an upload slot. Each read is raced against the timer because
 * cancelling (or destroying a `Readable.fromWeb`) doesn't settle until the
 * stalled phone sends again, so the cancel is never awaited.
 */
async function* readWithIdleTimeout(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  let done = false;
  try {
    while (!done) {
      let timer: NodeJS.Timeout | undefined;
      const chunk = await Promise.race([
        reader.read(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error("upload idle timeout")),
            IDLE_TIMEOUT_MS,
          );
        }),
      ]).finally(() => clearTimeout(timer));
      done = chunk.done;
      if (chunk.value) yield chunk.value;
    }
  } finally {
    if (!done) void reader.cancel().catch(() => {});
  }
}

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

  const maxBytes = env.MAX_UPLOAD_MB * 1024 * 1024;
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes + 64 * 1024) return error("too_large", 413);
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.startsWith("multipart/form-data") || !request.body) {
    return error("bad_request", 400);
  }

  // A full disk would take Postgres down too: refuse early.
  if (!(await hasRoomForUpload())) return error("storage_full", 507);

  // Wedding-day rush: cap uploads in flight; the client waits and retries.
  // Taken before the rate limit so a busy server doesn't burn guests' quota.
  const release = acquireUploadSlot();
  if (!release) {
    return Response.json(
      { error: "busy", retryAfterS: BUSY_RETRY_AFTER_S },
      { status: 503, headers: { "Retry-After": String(BUSY_RETRY_AFTER_S) } },
    );
  }

  if (viewer.kind !== "admin") {
    const ip = clientIp(request.headers);
    let limit: RateLimitResult;
    if (viewer.kind === "invitation") {
      limit = await consume("photoUpload", viewer.invitationId);
    } else {
      // Per phone, plus a generous per-IP ceiling against session minting.
      limit = await consume("photoUploadTableIp", ip);
      if (limit.ok) limit = await consume("photoUploadTable", viewer.sessionId);
    }
    if (!limit.ok) {
      release();
      return Response.json(
        { error: "rate_limited", retryAfterS: limit.retryAfterS },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterS) } },
      );
    }
  }

  const { id, rel: partRel } = newOriginalRelPath("part");
  const partAbs = resolveUploadPath(partRel);
  if (!partAbs) {
    release();
    return error("bad_request", 400);
  }

  let finalAbs: string | null = null;
  try {
    await mkdir(path.dirname(partAbs), { recursive: true });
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
      // Awaited below on success; when the request aborts first, its
      // rejection must not surface as an unhandled one.
      written.catch(() => {});
    });
    await pipeline(
      Readable.from(readWithIdleTimeout(request.body), { objectMode: false }),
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
    release();
    await rm(partAbs, { force: true });
  }
}

function error(code: string, status: number) {
  return Response.json({ error: code }, { status });
}
