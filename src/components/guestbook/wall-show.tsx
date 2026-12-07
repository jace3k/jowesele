"use client";

import { Expand, Pause, Play, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { pl } from "@/content/pl";
import type { GuestbookPrompt } from "@/lib/validation/guestbook";
import { SignatureView } from "./signature";

const t = pl.admin.guestbook.wallPage;
const SLIDE_MS = 12_000;
const REFRESH_MS = 30_000;

type Slide = {
  id: string;
  authorName: string;
  message: string;
  signature: string | null;
  prompt: GuestbookPrompt | null;
};

const control =
  "inline-flex size-12 items-center justify-center rounded-full bg-white/10 text-dwor-cream hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none";

/** Slideshow of guestbook entries on a dark Dworek background. */
export function GuestbookWallShow({
  entries,
  showQr,
}: {
  entries: Slide[];
  showQr: boolean;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [idle, setIdle] = useState(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A refresh brings new entries: jump to the newest one so it gets its moment.
  const [seen, setSeen] = useState(entries);
  if (seen !== entries) {
    const before = new Set(seen.map((e) => e.id));
    setSeen(entries);
    const fresh = entries.findIndex((e) => !before.has(e.id));
    setIndex(fresh >= 0 ? fresh : index % Math.max(1, entries.length));
  }
  useEffect(() => {
    if (!playing || entries.length < 2) return;
    const id = setInterval(
      () => setIndex((i) => (i + 1) % entries.length),
      SLIDE_MS,
    );
    return () => clearInterval(id);
  }, [playing, entries.length]);

  useEffect(() => {
    const id = setInterval(() => router.refresh(), REFRESH_MS);
    return () => clearInterval(id);
  }, [router]);

  // Hide the controls (and cursor) when the mouse rests.
  useEffect(() => {
    const wake = () => {
      setIdle(false);
      clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => setIdle(true), 3000);
    };
    wake();
    window.addEventListener("pointermove", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("keydown", wake);
      clearTimeout(idleTimer.current);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (entries.length === 0) return;
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % entries.length);
      if (e.key === "ArrowLeft")
        setIndex((i) => (i - 1 + entries.length) % entries.length);
      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [entries.length]);

  const slide = entries[index];
  const long = (slide?.message.length ?? 0) > 400;

  return (
    <div
      className={`relative flex min-h-dvh flex-col overflow-hidden bg-dwor-night text-dwor-cream ${idle ? "cursor-none" : ""}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(216,180,98,0.18),transparent_60%)]"
      />

      <div
        className={`absolute top-4 right-4 z-10 flex gap-2 transition-opacity ${idle ? "opacity-0" : "opacity-100"}`}
      >
        <button
          type="button"
          className={control}
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? t.pause : t.play}
        >
          {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
        </button>
        <button
          type="button"
          className={control}
          onClick={() => void document.documentElement.requestFullscreen?.()}
          aria-label={t.fullscreen}
        >
          <Expand aria-hidden />
        </button>
        <Link
          href="/admin/ksiega-gosci"
          className={control}
          aria-label={t.exit}
        >
          <X aria-hidden />
        </Link>
      </div>

      <main className="relative flex flex-1 items-center justify-center px-[6vw] py-[8vh]">
        {slide ? (
          <figure
            key={slide.id}
            className="max-w-[70rem] space-y-[4vh] text-center motion-safe:animate-in motion-safe:duration-1000 motion-safe:fade-in"
          >
            {slide.prompt && (
              <p className="text-[2vh] tracking-[0.3em] text-dwor-gold uppercase">
                {pl.guestbook.prompts[slide.prompt].label}
              </p>
            )}
            <blockquote
              className={`font-display leading-snug text-balance whitespace-pre-line ${long ? "text-[3.6vh]" : "text-[5.5vh]"}`}
            >
              „{slide.message}”
            </blockquote>
            <figcaption className="flex flex-col items-center gap-2">
              {slide.signature && (
                <SignatureView
                  d={slide.signature}
                  name={slide.authorName}
                  ink="text-dwor-gold"
                  className="max-w-[30vh]"
                />
              )}
              <span className="font-display text-[3.5vh] text-dwor-gold italic">
                — {slide.authorName}
              </span>
            </figcaption>
          </figure>
        ) : (
          <p className="font-display text-[5vh] italic">{t.empty}</p>
        )}
      </main>

      <footer className="relative flex items-end justify-between gap-6 px-[4vw] pb-[4vh]">
        <p className="max-w-[60vw] text-[2.2vh] text-dwor-cream/80">
          {pl.guestbook.title} · {showQr ? t.ctaQr : t.cta}
        </p>
        <div className="flex items-end gap-4">
          {entries.length > 0 && (
            <p className="text-[2vh] text-dwor-cream/60 tabular-nums">
              {t.counter(index + 1, entries.length)}
            </p>
          )}
          {showQr && (
            // eslint-disable-next-line @next/next/no-img-element -- admin-only PNG behind the session cookie
            <img
              src="/admin/zdjecia/qr.png"
              alt=""
              className="size-[16vh] rounded-lg bg-white p-2"
            />
          )}
        </div>
      </footer>
    </div>
  );
}
