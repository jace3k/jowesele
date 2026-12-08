"use client";

import { Check, ImagePlus, ImageUp, Loader2, RotateCw, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { toast } from "sonner";
import { adminButton } from "@/components/admin/controls";
import { useFileDrop } from "@/components/photos/use-file-drop";
import {
  PHOTO_ACCEPT,
  usePhotoUpload,
} from "@/components/photos/use-photo-upload";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";

const t = pl.admin.photos;
const g = pl.photos;

/**
 * "Dodaj zdjęcia" button plus a floating progress panel while uploading. On
 * desktop, files dragged over the window show a full-page drop overlay.
 */
export function AdminUploader({ maxMb }: { maxMb: number }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const { items, addFiles, retry, clearFinished, done, busy } = usePhotoUpload({
    maxMb,
    onSettled: () => {
      toast.success(g.afterUpload);
      router.refresh();
    },
  });
  const { dragging } = useFileDrop(addFiles, { anywhere: true });

  return (
    <>
      {dragging && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-6 backdrop-blur-sm"
        >
          <div className="flex size-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-primary text-center">
            <ImageUp className="size-12 text-primary" />
            <p className="text-xl font-semibold">{t.dropOverlay}</p>
            <p className="text-sm text-muted-foreground">
              {t.dropOverlayHint} · {g.maxSize(maxMb)}
            </p>
          </div>
        </div>
      )}
      <input
        ref={input}
        type="file"
        accept={PHOTO_ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <Button
        type="button"
        className={adminButton}
        title={t.uploadDropHint}
        onClick={() => input.current?.click()}
      >
        {busy ? (
          <Loader2 aria-hidden className="animate-spin" />
        ) : (
          <ImagePlus aria-hidden />
        )}
        {t.upload}
      </Button>

      {items.length > 0 && (
        <div
          role="region"
          aria-label={t.upload}
          className="fixed right-4 bottom-4 left-4 z-40 max-h-[50vh] overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg sm:left-auto sm:w-96"
        >
          <div className="flex items-center justify-between gap-2 border-b px-4 py-2">
            <p className="text-sm font-medium" aria-live="polite">
              {g.uploadingCount(done, items.length)}
            </p>
            {!busy && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-11 md:size-8"
                onClick={clearFinished}
                aria-label={pl.common.close}
              >
                <X aria-hidden />
              </Button>
            )}
          </div>
          <ul className="max-h-[calc(50vh-3rem)] divide-y overflow-y-auto">
            {items.map((item) => (
              <li
                key={item.key}
                className="flex min-h-11 items-center gap-3 px-4 py-1.5 text-sm"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{item.file.name}</span>
                  {item.status === "error" && (
                    <span className="block text-destructive">{item.error}</span>
                  )}
                </span>
                {item.status === "done" && (
                  <Check
                    aria-label={g.statusDone}
                    className="size-4 text-emerald-600"
                  />
                )}
                {(item.status === "queued" || item.status === "waiting") && (
                  <span className="text-muted-foreground">
                    {item.status === "waiting"
                      ? g.statusWaiting
                      : g.statusQueued}
                  </span>
                )}
                {item.status === "uploading" && (
                  <span className="tabular-nums">
                    {Math.round(item.progress * 100)}%
                  </span>
                )}
                {item.status === "error" && item.retryable && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11 md:size-8"
                    onClick={() => retry(item.key)}
                    aria-label={g.retry}
                  >
                    <RotateCw aria-hidden />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
