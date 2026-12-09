"use client";

import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Loader2,
  MoreHorizontal,
  RotateCw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import {
  deletePhotos,
  retryPhoto,
  setPhotosHidden,
} from "@/app/admin/(panel)/zdjecia/actions";
import { adminButton } from "@/components/admin/controls";
import { PhotoViewer, viewerAction } from "@/components/photos/photo-viewer";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pl } from "@/content/pl";
import { formatDayMonth, formatTime } from "@/lib/dates";
import type { AdminPhoto } from "@/lib/photos/queries";

const t = pl.admin.photos;
const item = "min-h-11 md:min-h-8";

function label(p: AdminPhoto) {
  return p.uploader ?? t.fromTable;
}

export function PhotoGrid({
  photos,
  page,
  pages,
  pageHref,
  emptyText,
}: {
  photos: AdminPhoto[];
  page: number;
  pages: number;
  /** Base href of the current filter; `page=N` is appended. */
  pageHref: string;
  emptyText: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string[] | null>(null);
  const [pending, start] = useTransition();

  // Drop selections that left the page after a refresh.
  const ids = useMemo(() => new Set(photos.map((p) => p.id)), [photos]);
  const chosen = [...selected].filter((id) => ids.has(id));
  const viewable = useMemo(() => photos.filter((p) => p.displayUrl), [photos]);

  const run = (fn: () => Promise<{ ok: boolean }>, after?: () => void) =>
    start(async () => {
      const res = await fn();
      if (res.ok) {
        toast.success(t.done);
        after?.();
        router.refresh();
      } else {
        toast.error(pl.common.errorGeneric);
      }
    });

  const hide = (list: string[], hidden: boolean) =>
    run(
      () => setPhotosHidden(list, hidden),
      () => setSelected(new Set()),
    );

  const toggle = (id: string, on: boolean) =>
    setSelected((s) => {
      const next = new Set(s);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  if (photos.length === 0) {
    return (
      <p className="rounded-xl border border-dashed px-4 py-12 text-center text-muted-foreground">
        {emptyText}
      </p>
    );
  }

  const allOnPage = chosen.length === photos.length;

  return (
    <div className="space-y-4">
      <div
        className={cn(
          "sticky top-14 z-20 -mx-1 flex min-h-14 flex-wrap items-center gap-2 rounded-lg px-1 py-2",
          chosen.length > 0 &&
            "border bg-background/95 px-3 shadow-sm backdrop-blur",
        )}
      >
        <label className="flex min-h-11 cursor-pointer items-center gap-3 pr-2 text-sm md:min-h-8">
          <Checkbox
            checked={
              allOnPage ? true : chosen.length > 0 ? "indeterminate" : false
            }
            onCheckedChange={(on) =>
              setSelected(on === true ? new Set(ids) : new Set())
            }
          />
          {chosen.length > 0 ? t.selected(chosen.length) : t.selectAll}
        </label>
        {chosen.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className={adminButton}
              disabled={pending}
              onClick={() => hide(chosen, true)}
            >
              <EyeOff aria-hidden />
              {t.hide}
            </Button>
            <Button
              variant="outline"
              className={adminButton}
              disabled={pending}
              onClick={() => hide(chosen, false)}
            >
              <Eye aria-hidden />
              {t.unhide}
            </Button>
            <Button
              variant="destructive"
              className={adminButton}
              disabled={pending}
              onClick={() => setConfirmDelete(chosen)}
            >
              <Trash2 aria-hidden />
              {t.delete}
            </Button>
            <Button
              variant="ghost"
              className={adminButton}
              onClick={() => setSelected(new Set())}
            >
              {t.clearSelection}
            </Button>
          </div>
        )}
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {photos.map((p) => {
          const i = viewable.indexOf(p);
          const isSelected = selected.has(p.id);
          return (
            <li
              key={p.id}
              className={cn(
                "group relative overflow-hidden rounded-xl border bg-muted",
                isSelected &&
                  "ring-2 ring-primary ring-offset-2 ring-offset-background",
              )}
            >
              <div className="relative aspect-square">
                {p.thumbUrl && i !== -1 ? (
                  <button
                    type="button"
                    className="block size-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
                    onClick={() => setOpen(i)}
                    aria-label={`${t.preview}: ${label(p)}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- /media needs the session cookie */}
                    <img
                      src={p.thumbUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={cn(
                        "size-full object-cover",
                        p.status === "hidden" && "opacity-40 grayscale",
                      )}
                    />
                  </button>
                ) : (
                  <div className="flex size-full flex-col items-center justify-center gap-2 p-3 text-center text-sm text-muted-foreground">
                    {p.status === "failed" ? (
                      <>
                        <AlertTriangle
                          aria-hidden
                          className="size-6 text-destructive"
                        />
                        <span className="line-clamp-3">
                          {p.error ?? t.statusLabels.failed}
                        </span>
                      </>
                    ) : (
                      <>
                        <Loader2
                          aria-hidden
                          className="size-6 animate-spin motion-reduce:animate-none"
                        />
                        {t.statusLabels.processing}
                      </>
                    )}
                  </div>
                )}

                <div className="absolute top-1 left-1">
                  <label className="grid size-11 cursor-pointer place-items-center">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={(on) => toggle(p.id, on === true)}
                      aria-label={t.select(label(p))}
                      className="size-5 border-white bg-black/30 shadow data-[state=checked]:border-primary"
                    />
                  </label>
                </div>
                {p.status !== "ready" && (
                  <Badge
                    variant={
                      p.status === "failed" ? "destructive" : "secondary"
                    }
                    className="absolute top-2.5 right-2.5"
                  >
                    {t.statusLabels[p.status]}
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-1 border-t bg-card py-1 pr-1 pl-3">
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-medium">{label(p)}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {formatDayMonth(new Date(p.createdAt))},{" "}
                    {formatTime(new Date(p.createdAt))}
                  </p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11 shrink-0 md:size-8"
                      aria-label={`${t.actions}: ${label(p)}`}
                    >
                      <MoreHorizontal aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {i !== -1 && (
                      <DropdownMenuItem
                        className={item}
                        onSelect={() => setOpen(i)}
                      >
                        <Eye aria-hidden />
                        {t.preview}
                      </DropdownMenuItem>
                    )}
                    {p.status === "ready" && (
                      <DropdownMenuItem
                        className={item}
                        onSelect={() => hide([p.id], true)}
                      >
                        <EyeOff aria-hidden />
                        {t.hide}
                      </DropdownMenuItem>
                    )}
                    {p.status === "hidden" && (
                      <DropdownMenuItem
                        className={item}
                        onSelect={() => hide([p.id], false)}
                      >
                        <Eye aria-hidden />
                        {t.unhide}
                      </DropdownMenuItem>
                    )}
                    {p.status === "failed" && (
                      <DropdownMenuItem
                        className={item}
                        onSelect={() => run(() => retryPhoto(p.id))}
                      >
                        <RotateCw aria-hidden />
                        {t.retry}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild className={item}>
                      <a href={`/admin/zdjecia/oryginal/${p.id}`} download>
                        <Download aria-hidden />
                        {t.original}
                      </a>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      className={item}
                      onSelect={() => setConfirmDelete([p.id])}
                    >
                      <Trash2 aria-hidden />
                      {t.delete}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          );
        })}
      </ul>

      {pages > 1 && (
        <nav
          className="flex items-center justify-center gap-3"
          aria-label={t.page(page, pages)}
        >
          <Button
            asChild={page > 1}
            variant="outline"
            className={adminButton}
            disabled={page <= 1}
          >
            {page > 1 ? (
              <Link href={`${pageHref}page=${page - 1}`}>
                <ChevronLeft aria-hidden />
                {t.prevPage}
              </Link>
            ) : (
              <span>
                <ChevronLeft aria-hidden />
                {t.prevPage}
              </span>
            )}
          </Button>
          <span className="text-sm text-muted-foreground tabular-nums">
            {t.page(page, pages)}
          </span>
          <Button
            asChild={page < pages}
            variant="outline"
            className={adminButton}
            disabled={page >= pages}
          >
            {page < pages ? (
              <Link href={`${pageHref}page=${page + 1}`}>
                {t.nextPage}
                <ChevronRight aria-hidden />
              </Link>
            ) : (
              <span>
                {t.nextPage}
                <ChevronRight aria-hidden />
              </span>
            )}
          </Button>
        </nav>
      )}

      <PhotoViewer
        photos={viewable}
        index={open}
        onIndexChange={setOpen}
        onClose={() => setOpen(null)}
        actions={(p) => {
          return (
            <>
              <button
                type="button"
                className={viewerAction}
                disabled={pending}
                onClick={() => hide([p.id], p.status === "ready")}
              >
                {p.status === "ready" ? (
                  <EyeOff aria-hidden className="size-5" />
                ) : (
                  <Eye aria-hidden className="size-5" />
                )}
                {p.status === "ready" ? t.hide : t.unhide}
              </button>
              <a
                href={`/admin/zdjecia/oryginal/${p.id}`}
                download
                className={viewerAction}
              >
                <Download aria-hidden className="size-5" />
                {t.original}
              </a>
              <button
                type="button"
                className={viewerAction}
                onClick={() => setConfirmDelete([p.id])}
              >
                <Trash2 aria-hidden className="size-5" />
                {t.delete}
              </button>
            </>
          );
        }}
      />

      <AlertDialog
        open={confirmDelete !== null}
        onOpenChange={(o) => !o && setConfirmDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t.deleteTitle(confirmDelete?.length ?? 1)}
            </AlertDialogTitle>
            <AlertDialogDescription>{t.deleteBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.cancel}</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                const list = confirmDelete ?? [];
                run(
                  () => deletePhotos(list),
                  () => {
                    setConfirmDelete(null);
                    setSelected(new Set());
                  },
                );
              }}
            >
              {t.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
