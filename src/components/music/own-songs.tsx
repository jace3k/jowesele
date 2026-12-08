"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cn } from "cn";
import { deleteOwnSong } from "@/app/(guest)/muzyka/actions";
import { guestCard } from "@/components/guest/guest-page";
import { guestTextButton } from "@/components/guestbook/styles";
import { pl } from "@/content/pl";
import type { OwnSong } from "@/lib/music/queries";
import { badge, SongLine } from "./song-line";

const t = pl.music;

const statusStyle = {
  pending: "bg-amber-100 text-amber-950",
  approved: "bg-emerald-100 text-emerald-950",
  hidden: "bg-stone-200 text-stone-900",
} as const;

/** The household's own wishes with moderation and DJ status; delete while still new. */
export function OwnSongs({ songs }: { songs: OwnSong[] }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (songs.length === 0) return null;

  return (
    <section className="space-y-4" aria-labelledby="own-songs-title">
      <h2 id="own-songs-title" className="font-display text-3xl font-semibold">
        {t.ownTitle}
      </h2>
      <p
        aria-live="polite"
        className="text-base font-semibold text-dwor-moss empty:hidden"
      >
        {message ?? ""}
      </p>
      <ul className="space-y-3">
        {songs.map((s) => (
          <li key={s.id} className={cn(guestCard, "space-y-3")}>
            <div className="flex flex-wrap gap-2">
              {s.kind === "do_not_play" && (
                <span className={cn(badge, "bg-red-100 text-red-950")}>
                  {t.kindBadge.do_not_play}
                </span>
              )}
              <span className={cn(badge, statusStyle[s.status])}>
                {t.status[s.status]}
              </span>
              {s.djStatus !== "new" && (
                <span
                  className={cn(
                    badge,
                    s.djStatus === "rejected"
                      ? "bg-stone-200 text-stone-900"
                      : "bg-dwor-gold/30 text-dwor-night",
                  )}
                >
                  {t.djStatus[s.djStatus]}
                </span>
              )}
            </div>
            <SongLine
              title={s.title}
              artist={s.artist}
              link={s.link}
              dedication={s.dedication}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              {s.kind === "request" && s.status === "approved" ? (
                <p className="text-base text-dwor-ink/70">{t.votes(s.votes)}</p>
              ) : (
                <span />
              )}
              {s.deletable && (
                <button
                  type="button"
                  disabled={pending}
                  aria-label={t.deleteLabel(s.title)}
                  className={guestTextButton}
                  onClick={() => {
                    if (!window.confirm(t.deleteConfirm)) return;
                    start(async () => {
                      const res = await deleteOwnSong(s.id);
                      setMessage(res.ok ? t.deleted : t.saveFailed);
                      if (res.ok) router.refresh();
                    });
                  }}
                >
                  <Trash2 aria-hidden className="size-5" />
                  {t.delete}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
