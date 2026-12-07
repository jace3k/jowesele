"use client";

import { Check, ImagePlus, Loader2, RotateCw, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { toast } from "sonner";
import { adminButton } from "@/components/admin/controls";
import {
  PHOTO_ACCEPT,
  usePhotoUpload,
} from "@/components/photos/use-photo-upload";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";

const t = pl.admin.photos;
const g = pl.photos;

/** "Dodaj zdjęcia" button plus a floating progress panel while uploading. */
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

  return (
    <>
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
