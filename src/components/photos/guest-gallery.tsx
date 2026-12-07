"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { deleteOwnPhoto, loadMorePhotos } from "@/app/(guest)/zdjecia/actions";
import { pl } from "@/content/pl";
import type { GalleryPage, GalleryPhoto } from "@/lib/photos/queries";
import type { GalleryCursor } from "@/lib/validation/photos";
import { PhotoViewer, viewerAction } from "./photo-viewer";

const t = pl.photos;
const POLL_MS = 4000;
const MAX_POLLS = 30;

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

  // Own photos still processing: refresh until the worker is done.
  const processing = list.some((p) => p.status === "processing");
  useEffect(() => {
    if (!processing) return;
    let polls = 0;
    const id = setInterval(() => {
      if (++polls > MAX_POLLS) clearInterval(id);
      else router.refresh();
    }, POLL_MS);
    return () => clearInterval(id);
  }, [processing, router]);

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
