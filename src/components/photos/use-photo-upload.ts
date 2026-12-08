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
  /** "waiting": the server was busy or the network dropped; retries by itself. */
  status: "queued" | "uploading" | "waiting" | "done" | "error";
  /** 0–1 while uploading. */
  progress: number;
  error?: string;
  /** False for files rejected before upload (wrong type, too large). */
  retryable: boolean;
  /** Automatic retries so far. */
  attempts: number;
};

/**
 * Automatic retries. Busy (503) and rate-limited (429) answers mean "wait
 * your turn" and carry Retry-After, so they get many tries; network drops and
 * gateway errors (flaky venue Wi-Fi, a restart) get fewer.
 */
const MAX_WAIT_RETRIES = 40;
const MAX_NETWORK_RETRIES = 8;

type SendResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
      retryAfterS?: number;
      transient: boolean;
      wait: boolean;
    };

/** Exponential backoff with jitter, never sooner than the server asked. */
function retryDelayMs(attempt: number, retryAfterS = 0) {
  const backoff = Math.min(60, 2 * 2 ** attempt);
  const base = Math.max(retryAfterS, backoff);
  return (base + Math.random() * base * 0.5) * 1000;
}

function errorMessage(status: number, code: string | undefined, maxMb: number) {
  if (status === 413 || code === "too_large") return t.tooLarge(maxMb);
  if (status === 415 || code === "invalid_type") return t.invalidType;
  if (status === 429) return t.rateLimited;
  if (status === 507) return t.storageFull;
  if (code === "disabled") return t.uploadDisabled;
  if (status === 401) return t.sessionExpired;
  return t.uploadFailed;
}

function send(
  item: UploadItem,
  onProgress: (p: number) => void,
  maxMb: number,
): Promise<SendResult> {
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
      const retryAfterS = Number(xhr.getResponseHeader("Retry-After")) || 0;
      const wait = xhr.status === 503 || xhr.status === 429;
      resolve({
        ok: false,
        error: errorMessage(xhr.status, code, maxMb),
        retryAfterS,
        wait,
        // Aborted streams and gateway hiccups are worth another go.
        transient:
          wait ||
          xhr.status === 502 ||
          xhr.status === 504 ||
          code === "upload_failed",
      });
    };
    xhr.onerror = () =>
      resolve({
        ok: false,
        error: t.uploadFailed,
        transient: true,
        wait: false,
      });
    xhr.send(form);
  });
}

const isPending = (i: UploadItem) =>
  i.status === "queued" || i.status === "uploading" || i.status === "waiting";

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
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);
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
          if (res.ok) {
            succeeded.current++;
            return patch(item.key, { status: "done", progress: 1 });
          }
          const limit = res.wait ? MAX_WAIT_RETRIES : MAX_NETWORK_RETRIES;
          if (res.transient && item.attempts < limit) {
            patch(item.key, {
              status: "waiting",
              progress: 0,
              attempts: item.attempts + 1,
            });
            const timer = setTimeout(
              () => {
                timers.current.delete(timer);
                patch(item.key, { status: "queued" });
              },
              retryDelayMs(item.attempts, res.retryAfterS),
            );
            timers.current.add(timer);
            return;
          }
          patch(item.key, { status: "error", error: res.error });
        },
      );
    }
    if (!items.some(isPending) && succeeded.current > 0) {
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
          attempts: 0,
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
    (key: string) =>
      patch(key, { status: "queued", error: undefined, attempts: 0 }),
    [patch],
  );

  const clearFinished = useCallback(() => {
    setItems((list) => list.filter(isPending));
  }, []);

  const done = items.filter((i) => i.status === "done").length;
  const busy = items.some(isPending);

  // Leaving the page would drop the rest of the queue: ask first.
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  return { items, addFiles, retry, clearFinished, done, busy };
}
