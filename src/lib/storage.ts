import { randomUUID } from "node:crypto";
import path from "node:path";
import { env } from "@/lib/env";

/**
 * Upload layout under UPLOADS_DIR (a Docker volume, never served statically):
 *   originals/{yyyy}/{uuid}.{ext}   private, admin download only (EXIF intact)
 *   display/{yyyy}/{uuid}.webp      ≤2048px, EXIF stripped
 *   thumbs/{yyyy}/{uuid}.webp       ~400px, EXIF stripped
 * DB stores paths relative to UPLOADS_DIR. Derived files are served by
 * /media/[...path] after a session check.
 */
export type UploadKind = "originals" | "display" | "thumbs";

export function uploadsRoot(): string {
  return path.resolve(env.UPLOADS_DIR);
}

export function newOriginalRelPath(
  ext: string,
  now = new Date(),
): { id: string; rel: string } {
  const id = randomUUID();
  return {
    id,
    rel: path.posix.join(
      "originals",
      String(now.getUTCFullYear()),
      `${id}.${ext}`,
    ),
  };
}

export function derivedRelPath(
  kind: Exclude<UploadKind, "originals">,
  originalRel: string,
): string {
  const [, year, file] = originalRel.split("/");
  const id = path.parse(file ?? "").name;
  return path.posix.join(kind, year ?? "unknown", `${id}.webp`);
}

/** Resolve a relative path safely inside UPLOADS_DIR (prevents path traversal). */
export function resolveUploadPath(rel: string): string | null {
  const root = uploadsRoot();
  const abs = path.resolve(root, rel);
  return abs.startsWith(root + path.sep) ? abs : null;
}
