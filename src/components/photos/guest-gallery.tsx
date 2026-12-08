"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  countStillProcessing,
  deleteOwnPhoto,
  loadMorePhotos,
} from "@/app/(guest)/zdjecia/actions";
import { pl } from "@/content/pl";
import type { GalleryPage, GalleryPhoto } from "@/lib/photos/queries";
import type { GalleryCursor } from "@/lib/validation/photos";
import { PhotoViewer, viewerAction } from "./photo-viewer";

const t = pl.photos;
/** Poll backoff while own photos are processing: 5 s → 30 s, for 20 min. */
const POLL_FIRST_MS = 5000;
const POLL_MAX_MS = 30_000;
const POLL_FOR_MS = 20 * 60_000;

/** Shown while the household's own uploads are still in the worker. */
function ProcessingTile() {
  return (
    <div className="flex aspect-square flex-col items-center justify-center gap-2 rounded-lg bg-dwor-cream p-2 text-center text-sm text-dwor-ink/80">
      <Loader2
        aria-hidden
        className="size-6 animate-spin motion-reduce:animate-none"
      />
      {t.processing}
    </div>
  );
}

export function GuestGallery({
  initial,
  emptyText,
}: {
  initial: GalleryPage;
  emptyText: string;
}) {
  const router = useRouter();
  const [more, setMore] = useState<GalleryPhoto[]>([]);
  const [next, setNext] = useState<GalleryCursor | null | undefined>(undefined);
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<number | null>(null);
  const [loading, startLoading] = useTransition();
  const [deleting, startDeleting] = useTransition();

  // A refresh replaces the first page; later pages stay, deduplicated.
  const list = useMemo(() => {
    const seen = new Set<string>();
    return [...initial.photos, ...more].filter((p) => {
      if (seen.has(p.id) || removed.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
  }, [initial.photos, more, removed]);
  const viewable = useMemo(
    () => list.filter((p) => p.status === "ready" && p.displayUrl),
    [list],
  );
  const cursor = next === undefined ? initial.next : next;

  // Own photos still in the worker queue: ask cheaply (one query, no page
  // render) with backoff, and re-render only once some are ready. At peak
  // the queue may take a while, and a hundred phones re-rendering the page
  // every few seconds would compete with the worker for the same server.
  const processingKey = list
    .filter((p) => p.status === "processing")
    .map((p) => p.id)
    .join(",");
  useEffect(() => {
    if (!processingKey) return;
    const ids = processingKey.split(",").slice(0, 200);
    const until = Date.now() + POLL_FOR_MS;
    let delay = POLL_FIRST_MS;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const tick = async () => {
      if (stopped || Date.now() > until) return;
      if (!document.hidden) {
        const left = await countStillProcessing(ids).catch(() => ids.length);
        if (stopped) return;
        if (left < ids.length) return router.refresh();
      }
      delay = Math.min(POLL_MAX_MS, delay * 1.5);
      timer = setTimeout(tick, delay);
    };
    timer = setTimeout(tick, delay);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [processingKey, router]);

  if (list.length === 0) {
    return <p className="text-lg text-dwor-ink/80">{emptyText}</p>;
  }

  return (
    <section aria-label={t.galleryLabel} className="space-y-4">
      <p className="text-base font-semibold tracking-[0.12em] text-dwor-moss uppercase">
        {t.count(initial.total)}
      </p>
      <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 sm:gap-2">
        {list.map((p) => {
          const i = viewable.indexOf(p);
          return (
            <li key={p.id}>
              {i === -1 || !p.thumbUrl ? (
                <ProcessingTile />
              ) : (
                <button
                  type="button"
                  onClick={() => setOpen(i)}
                  aria-label={t.openPhoto(i + 1, p.uploader)}
                  className="block aspect-square w-full overflow-hidden rounded-lg bg-dwor-cream focus-visible:ring-3 focus-visible:ring-dwor-gold focus-visible:outline-none"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- /media needs the session cookie */}
                  <img
                    src={p.thumbUrl}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    width={p.width ?? undefined}
                    height={p.height ?? undefined}
                    className="size-full object-cover transition-transform duration-300 hover:scale-105 motion-reduce:transition-none"
                  />
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {cursor && (
        <button
          type="button"
          disabled={loading}
          onClick={() =>
            startLoading(async () => {
              const page = await loadMorePhotos(cursor);
              if (!page) return;
              setMore((m) => [...m, ...page.photos]);
              setNext(page.next);
            })
          }
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-dwor-moss px-6 text-lg font-semibold text-dwor-moss hover:bg-dwor-moss hover:text-white focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none disabled:opacity-60"
        >
          {loading && <Loader2 aria-hidden className="size-5 animate-spin" />}
          {t.loadMore}
        </button>
      )}

      <PhotoViewer
        photos={viewable}
        index={open}
        onIndexChange={setOpen}
        onClose={() => setOpen(null)}
        actions={(photo) =>
          photo.own && (
            <button
              type="button"
              disabled={deleting}
              className={viewerAction}
              onClick={() => {
                if (!window.confirm(t.viewer.deleteConfirm)) return;
                startDeleting(async () => {
                  const res = await deleteOwnPhoto(photo.id);
                  if (res.ok) {
                    setRemoved((s) => new Set(s).add(photo.id));
                    router.refresh();
                  }
                });
              }}
            >
              <Trash2 aria-hidden className="size-5" />
              {t.viewer.delete}
            </button>
          )
        }
      />
    </section>
  );
}
