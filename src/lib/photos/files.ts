import { rm } from "node:fs/promises";
import { resolveUploadPath } from "@/lib/storage";

/** Removes a photo's original and derivatives from disk; missing files are fine. */
export async function deletePhotoFiles(row: {
  originalPath: string;
  displayPath: string | null;
  thumbPath: string | null;
}): Promise<void> {
  const paths = [row.originalPath, row.displayPath, row.thumbPath];
  await Promise.all(
    paths.map(async (rel) => {
      const abs = rel ? resolveUploadPath(rel) : null;
      if (abs) await rm(abs, { force: true });
    }),
  );
}

/** URL of a derived file, served by /media after a session check. */
export function mediaUrl(rel: string | null): string | null {
  return rel ? `/media/${rel}` : null;
}
