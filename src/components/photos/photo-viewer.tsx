"use client";

import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { type ReactNode, useEffect, useRef } from "react";
import { pl } from "@/content/pl";
import { formatDateTime } from "@/lib/dates";
import type { GalleryPhoto } from "@/lib/photos/queries";

const t = pl.photos.viewer;

const iconButton =
  "grid size-12 shrink-0 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none disabled:invisible";
export const viewerAction =
  "inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-base font-medium text-white transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none";

/**
 * Full-screen photo viewer: display-size image, swipe or arrow keys to move,
 * Esc to close, download, plus caller-provided actions (delete, hide…).
 * Only photos with a display URL should be passed in.
 */
export function PhotoViewer<P extends GalleryPhoto>({
  photos,
  index,
  onIndexChange,
  onClose,
  actions,
}: {
  photos: P[];
  index: number | null;
  onIndexChange: (i: number) => void;
  onClose: () => void;
  actions?: (photo: P) => ReactNode;
}) {
  const photo = index === null ? undefined : photos[index];
  const hasPrev = index !== null && index > 0;
  const hasNext = index !== null && index < photos.length - 1;
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const go = (delta: number) => {
    if (index === null) return;
    const next = index + delta;
    if (next >= 0 && next < photos.length) onIndexChange(next);
  };

  // Warm the cache for the neighbours so swiping feels instant.
  useEffect(() => {
    if (index === null) return;
    for (const i of [index - 1, index + 1]) {
      const url = photos[i]?.displayUrl;
      if (url) new Image().src = url;
    }
  }, [index, photos]);

  // The list can shrink under an open viewer (a photo deleted or hidden).
  useEffect(() => {
    if (index !== null && !photo) {
      if (photos.length === 0) onClose();
      else onIndexChange(photos.length - 1);
    }
  }, [index, photo, photos.length, onClose, onIndexChange]);

  return (
    <DialogPrimitive.Root
      open={photo !== undefined}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/95" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col text-white outline-none"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") go(-1);
            if (e.key === "ArrowRight") go(1);
          }}
        >
          <DialogPrimitive.Title className="sr-only">
            {t.label}
          </DialogPrimitive.Title>
          {photo && index !== null && (
            <>
              <div className="flex items-center justify-between gap-4 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
                <p
                  className="pl-2 text-base text-white/80 tabular-nums"
                  aria-live="polite"
                >
                  {t.position(index + 1, photos.length)}
                </p>
                <DialogPrimitive.Close
                  className={iconButton}
                  aria-label={t.close}
                >
                  <X aria-hidden className="size-6" />
                </DialogPrimitive.Close>
              </div>

              <div
                className="relative flex min-h-0 flex-1 touch-pan-y items-center justify-center select-none"
                onPointerDown={(e) => {
                  swipe.current = { x: e.clientX, y: e.clientY };
                }}
                onPointerUp={(e) => {
                  const start = swipe.current;
                  swipe.current = null;
                  if (!start) return;
                  const dx = e.clientX - start.x;
                  const dy = e.clientY - start.y;
                  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
                    go(dx < 0 ? 1 : -1);
                  }
                }}
                onPointerCancel={() => (swipe.current = null)}
              >
                {photo.displayUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- /media needs the session cookie; the Next optimizer fetches without it
                  <img
                    key={photo.id}
                    src={photo.displayUrl}
                    alt={photo.uploader ? t.by(photo.uploader) : t.label}
                    width={photo.width ?? undefined}
                    height={photo.height ?? undefined}
                    draggable={false}
                    className="max-h-full max-w-full object-contain"
                  />
                )}
                <button
                  type="button"
                  className={`${iconButton} absolute left-2 hidden sm:grid`}
                  onClick={() => go(-1)}
                  disabled={!hasPrev}
                  aria-label={t.prev}
                >
                  <ChevronLeft aria-hidden className="size-7" />
                </button>
                <button
                  type="button"
                  className={`${iconButton} absolute right-2 hidden sm:grid`}
                  onClick={() => go(1)}
                  disabled={!hasNext}
                  aria-label={t.next}
                >
                  <ChevronRight aria-hidden className="size-7" />
                </button>
              </div>

              <div className="flex flex-col gap-3 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 text-base">
                  {photo.uploader && (
                    <p className="truncate font-medium">
                      {t.by(photo.uploader)}
                    </p>
                  )}
                  <p className="text-white/70">
                    {formatDateTime(new Date(photo.createdAt))}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {/* Phones: big prev/next in the bottom bar, in thumb reach. */}
                  <button
                    type="button"
                    className={`${iconButton} sm:hidden`}
                    onClick={() => go(-1)}
                    disabled={!hasPrev}
                    aria-label={t.prev}
                  >
                    <ChevronLeft aria-hidden className="size-7" />
                  </button>
                  <button
                    type="button"
                    className={`${iconButton} sm:hidden`}
                    onClick={() => go(1)}
                    disabled={!hasNext}
                    aria-label={t.next}
                  >
                    <ChevronRight aria-hidden className="size-7" />
                  </button>
                  {photo.displayUrl && (
                    <a
                      href={`${photo.displayUrl}?download=1`}
                      download
                      className={viewerAction}
                    >
                      <Download aria-hidden className="size-5" />
                      {t.download}
                    </a>
                  )}
                  {actions?.(photo)}
                </div>
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
