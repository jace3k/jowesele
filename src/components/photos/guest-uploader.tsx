"use client";

import { cn } from "cn";
import { Camera, Check, ImageUp, RotateCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { guestCard } from "@/components/guest/guest-page";
import { pl } from "@/content/pl";
import {
  PHOTO_ACCEPT,
  type UploadItem,
  usePhotoUpload,
} from "./use-photo-upload";
import { useFileDrop } from "./use-file-drop";

const t = pl.photos;
const CAPTION_KEY = "wesele-photo-caption";

const cta =
  "inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-linear-to-b from-dwor-gold-soft to-dwor-gold px-8 text-lg font-semibold text-dwor-night shadow-md ring-1 ring-white/60 transition-transform hover:-translate-y-0.5 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-dwor-ink focus-visible:ring-offset-2 focus-visible:outline-none";

/**
 * Guest upload card. Table-QR guests have no household name, so they may type
 * a caption, remembered on this device for the rest of the evening. On
 * devices with a mouse the button sits in a drag-and-drop area.
 */
export function GuestUploader({
  maxMb,
  askCaption,
}: {
  maxMb: number;
  askCaption: boolean;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const captionId = useId();
  const caption = useRef<HTMLInputElement>(null);
  const [thanks, setThanks] = useState(false);
  const { items, addFiles, retry, clearFinished, done, busy } = usePhotoUpload({
    maxMb,
    onSettled: () => {
      setThanks(true);
      router.refresh();
    },
  });

  useEffect(() => {
    if (caption.current) {
      caption.current.value = localStorage.getItem(CAPTION_KEY) ?? "";
    }
  }, [askCaption]);

  const add = (files: Iterable<File>) => {
    setThanks(false);
    addFiles(files, caption.current?.value ?? "");
  };
  const { dragging, over, zoneProps } = useFileDrop(add);

  const total = items.length;

  return (
    <section className={`${guestCard} space-y-4`} aria-label={t.upload}>
      {askCaption && (
        <div className="space-y-1">
          <label htmlFor={captionId} className="block text-base font-semibold">
            {t.captionLabel}
          </label>
          <input
            id={captionId}
            ref={caption}
            maxLength={60}
            autoComplete="name"
            placeholder={t.captionPlaceholder}
            onChange={(e) => localStorage.setItem(CAPTION_KEY, e.target.value)}
            className="min-h-11 w-full rounded-xl border border-dwor-ink/25 bg-white px-4 text-lg placeholder:text-dwor-ink/45 focus-visible:border-dwor-moss focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none"
          />
        </div>
      )}

      <input
        ref={input}
        type="file"
        accept={PHOTO_ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) add(e.target.files);
          e.target.value = "";
        }}
      />
      <div
        {...zoneProps}
        className={cn(
          "space-y-4 rounded-2xl transition-colors pointer-fine:border-2 pointer-fine:border-dashed pointer-fine:border-dwor-ink/30 pointer-fine:px-6 pointer-fine:py-8",
          dragging &&
            "pointer-fine:border-dwor-moss pointer-fine:bg-dwor-moss/5",
          over && "pointer-fine:border-solid pointer-fine:bg-dwor-moss/10",
        )}
      >
        <div
          aria-hidden
          className="hidden flex-col items-center gap-2 text-center pointer-fine:flex"
        >
          <ImageUp
            className={cn(
              "size-10 text-dwor-moss transition-transform",
              over && "-translate-y-1",
            )}
          />
          <p className="text-lg font-semibold">
            {over ? t.dropRelease : t.dropTitle}
          </p>
          <p className="text-base text-dwor-ink/70">{t.dropOr}</p>
        </div>
        <button
          type="button"
          className={cn(
            cta,
            "pointer-fine:mx-auto pointer-fine:flex pointer-fine:w-fit",
          )}
          onClick={() => input.current?.click()}
        >
          <Camera aria-hidden className="size-6" />
          {busy ? t.uploading : t.upload}
        </button>
        <p className="text-center text-base text-dwor-ink/70">
          {t.uploadHint} {t.maxSize(maxMb)}
        </p>
      </div>

      <p
        aria-live="polite"
        className="text-center text-base font-semibold text-dwor-moss empty:hidden"
      >
        {busy && total > 0
          ? t.uploadingCount(done, total)
          : thanks
            ? t.afterUpload
            : ""}
      </p>

      {total > 0 && (
        <>
          <ul className="max-h-72 space-y-2 overflow-y-auto">
            {items.map((item) => (
              <UploadRow
                key={item.key}
                item={item}
                onRetry={() => retry(item.key)}
              />
            ))}
          </ul>
          {!busy && (
            <button
              type="button"
              onClick={clearFinished}
              className="min-h-11 w-full rounded-full text-base font-semibold text-dwor-moss underline underline-offset-4 hover:text-dwor-ink focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none"
            >
              {t.clearDone}
            </button>
          )}
        </>
      )}
    </section>
  );
}

function UploadRow({
  item,
  onRetry,
}: {
  item: UploadItem;
  onRetry: () => void;
}) {
  return (
    <li className="rounded-xl bg-dwor-cream/50 px-3 py-2">
      <div className="flex min-h-11 items-center gap-3">
        <span className="min-w-0 flex-1 truncate text-base">
          {item.file.name}
        </span>
        {item.status === "done" && (
          <span className="flex items-center gap-1 text-base font-semibold text-dwor-moss">
            <Check aria-hidden className="size-5" />
            {t.statusDone}
          </span>
        )}
        {(item.status === "queued" || item.status === "waiting") && (
          <span className="text-base text-dwor-ink/70">
            {item.status === "waiting" ? t.statusWaiting : t.statusQueued}
          </span>
        )}
        {item.status === "uploading" && (
          <span className="text-base text-dwor-ink/80 tabular-nums">
            {Math.round(item.progress * 100)}%
          </span>
        )}
        {item.status === "error" && item.retryable && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-base font-semibold text-dwor-moss underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none"
          >
            <RotateCw aria-hidden className="size-4" />
            {t.retry}
          </button>
        )}
      </div>
      {item.status === "uploading" && (
        <div
          role="progressbar"
          aria-label={item.file.name}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(item.progress * 100)}
          className="h-2 overflow-hidden rounded-full bg-dwor-ink/10"
        >
          <div
            className="h-full rounded-full bg-dwor-moss transition-[width]"
            style={{ width: `${item.progress * 100}%` }}
          />
        </div>
      )}
      {item.status === "error" && (
        <p className="pb-1 text-base text-red-800">{item.error}</p>
      )}
    </li>
  );
}
