"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pl } from "@/content/pl";
import { looksLikePhotoFile } from "@/lib/validation/photos";

const t = pl.photos;

/** File picker filter; HEIC by extension because some browsers lack its MIME type. */
export const PHOTO_ACCEPT = "image/*,.heic,.heif";

/** Two uploads in flight: fast on wedding-venue Wi-Fi, gentle on the VPS. */
const PARALLEL = 2;

export type UploadItem = {
  key: string;
  file: File;
  caption: string;
  status: "queued" | "uploading" | "done" | "error";
  /** 0–1 while uploading. */
  progress: number;
  error?: string;
  /** False for files rejected before upload (wrong type, too large). */
  retryable: boolean;
};

function errorMessage(status: number, code: string | undefined, maxMb: number) {
  if (status === 413 || code === "too_large") return t.tooLarge(maxMb);
  if (status === 415 || code === "invalid_type") return t.invalidType;
  if (status === 429) return t.rateLimited;
  if (code === "disabled") return t.uploadDisabled;
  if (status === 401) return t.sessionExpired;
  return t.uploadFailed;
}

function send(
  item: UploadItem,
  onProgress: (p: number) => void,
  maxMb: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return new Promise((resolve) => {
    const form = new FormData();
    // The caption must precede the file: the server reads fields in order.
    if (item.caption) form.append("name", item.caption);
    form.append("file", item.file, item.file.name);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/photos");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status === 201) return resolve({ ok: true });
      let code: string | undefined;
      try {
        code = (JSON.parse(xhr.responseText) as { error?: string }).error;
      } catch {}
      resolve({ ok: false, error: errorMessage(xhr.status, code, maxMb) });
    };
    xhr.onerror = () => resolve({ ok: false, error: t.uploadFailed });
    xhr.send(form);
  });
}

/**
 * Upload queue for the guest and admin photo pages. `onSettled` fires once
 * every queued file has finished (successfully or not) and at least one
 * succeeded, so the page can refresh its gallery.
 */
export function usePhotoUpload({
  maxMb,
  onSettled,
}: {
  maxMb: number;
  onSettled?: () => void;
}) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const running = useRef(new Set<string>());
  const succeeded = useRef(0);
  const onSettledRef = useRef(onSettled);
  useEffect(() => {
    onSettledRef.current = onSettled;
  });

  const patch = useCallback((key: string, p: Partial<UploadItem>) => {
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...p } : i)));
  }, []);

  // Start queued items whenever a slot frees up.
  useEffect(() => {
    const free = PARALLEL - running.current.size;
    const next = items
      .filter((i) => i.status === "queued" && !running.current.has(i.key))
      .slice(0, Math.max(0, free));
    for (const item of next) {
      running.current.add(item.key);
      patch(item.key, { status: "uploading", progress: 0 });
      void send(item, (progress) => patch(item.key, { progress }), maxMb).then(
        (res) => {
          running.current.delete(item.key);
          if (res.ok) succeeded.current++;
          patch(
            item.key,
            res.ok
              ? { status: "done", progress: 1 }
              : { status: "error", error: res.error },
          );
        },
      );
    }
    const busy = items.some(
      (i) => i.status === "queued" || i.status === "uploading",
    );
    if (!busy && succeeded.current > 0) {
      succeeded.current = 0;
      onSettledRef.current?.();
    }
  }, [items, maxMb, patch]);

  const addFiles = useCallback(
    (files: Iterable<File>, caption = "") => {
      const maxBytes = maxMb * 1024 * 1024;
      const added = [...files].map((file): UploadItem => {
        const base = {
          key: crypto.randomUUID(),
          file,
          caption: caption.trim(),
          progress: 0,
          retryable: false,
        };
        if (!looksLikePhotoFile(file)) {
          return { ...base, status: "error", error: t.invalidType };
        }
        if (file.size > maxBytes) {
          return { ...base, status: "error", error: t.tooLarge(maxMb) };
        }
        return { ...base, status: "queued", retryable: true };
      });
      setItems((list) => [...list, ...added]);
    },
    [maxMb],
  );

  const retry = useCallback(
    (key: string) => patch(key, { status: "queued", error: undefined }),
    [patch],
  );

  const clearFinished = useCallback(() => {
    setItems((list) =>
      list.filter((i) => i.status === "queued" || i.status === "uploading"),
    );
  }, []);

  const done = items.filter((i) => i.status === "done").length;
  const busy = items.some(
    (i) => i.status === "queued" || i.status === "uploading",
  );
  return { items, addFiles, retry, clearFinished, done, busy };
}
