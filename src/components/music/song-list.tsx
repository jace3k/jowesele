"use client";

import { ThumbsUp } from "lucide-react";
import { useState, useTransition } from "react";
import { cn } from "cn";
import { loadListPage, toggleVote } from "@/app/(guest)/muzyka/actions";
import { guestCard } from "@/components/guest/guest-page";
import { guestTextButton } from "@/components/guestbook/styles";
import { pl } from "@/content/pl";
import type { GuestSort, ListPage, ListSong } from "@/lib/music/queries";
import { badge, SongLine } from "./song-line";

const t = pl.music;
const SORTS: GuestSort[] = ["popular", "newest"];

/** Approved requests from everyone, with votes, a sort switch and "Pokaż więcej". */
export function SongList({
  initial,
  canVote,
}: {
  initial: ListPage;
  /** Households vote; table sessions and admins only see counts. */
  canVote: boolean;
}) {
  const [songs, setSongs] = useState(initial.songs);
  const [page, setPage] = useState(initial.page);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [sort, setSort] = useState<GuestSort>("popular");
  const [loading, start] = useTransition();

  // A server refresh (new request) hands in a new first page (popular order).
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setSongs(initial.songs);
    setPage(initial.page);
    setHasMore(initial.hasMore);
    setSort("popular");
  }

  const load = (nextPage: number, nextSort: GuestSort) =>
    start(async () => {
      const next = await loadListPage(nextPage, nextSort);
      if (!next) return;
      setSongs((cur) => {
        if (nextPage === 1) return next.songs;
        const known = new Set(cur.map((s) => s.id));
        return [...cur, ...next.songs.filter((s) => !known.has(s.id))];
      });
      setPage(next.page);
      setHasMore(next.hasMore);
      setSort(nextSort);
    });

  if (songs.length === 0) {
    return <p className="text-lg text-dwor-ink/80">{t.empty}</p>;
  }

  return (
    <>
      <div
        role="group"
        aria-label={t.sortLabel}
        className="inline-flex w-fit gap-1 rounded-full border border-dwor-ink/20 bg-white p-1"
      >
        {SORTS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={sort === s}
            disabled={loading}
            onClick={() => sort !== s && load(1, s)}
            className={cn(
              "min-h-11 rounded-full px-4 text-base font-semibold focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none",
              sort === s
                ? "bg-dwor-moss text-dwor-cream"
                : "text-dwor-ink/80 hover:bg-dwor-cream",
            )}
          >
            {t.sort[s]}
          </button>
        ))}
      </div>
      <ol className="space-y-3">
        {songs.map((song) => (
          <li
            key={song.id}
            className={cn(guestCard, "flex items-start gap-3 p-4")}
          >
            <div className="min-w-0 flex-1 space-y-2">
              {(song.mine || song.djStatus === "played") && (
                <div className="flex flex-wrap gap-2">
                  {song.mine && (
                    <span
                      className={cn(badge, "bg-dwor-moss/15 text-dwor-night")}
                    >
                      {t.yours}
                    </span>
                  )}
                  {song.djStatus === "played" && (
                    <span
                      className={cn(badge, "bg-dwor-gold/30 text-dwor-night")}
                    >
                      {t.djStatus.played}
                    </span>
                  )}
                </div>
              )}
              <SongLine
                title={song.title}
                artist={song.artist}
                link={song.link}
                dedication={song.dedication}
                requester={song.requester}
              />
            </div>
            <VoteButton song={song} enabled={canVote && !song.mine} />
          </li>
        ))}
      </ol>
      {hasMore && (
        <button
          type="button"
          onClick={() => load(page + 1, sort)}
          disabled={loading}
          className={cn(guestTextButton, "mx-auto")}
        >
          {loading ? pl.common.loading : t.loadMore}
        </button>
      )}
    </>
  );
}

function VoteButton({ song, enabled }: { song: ListSong; enabled: boolean }) {
  const [voted, setVoted] = useState(song.voted);
  const [count, setCount] = useState(song.votes);
  const [pending, start] = useTransition();

  if (!enabled) {
    return (
      <p
        className="flex min-h-11 shrink-0 flex-col items-center justify-center px-2 text-dwor-ink/75"
        aria-label={t.votes(count)}
      >
        <ThumbsUp aria-hidden className="size-5" />
        <span className="text-base font-semibold tabular-nums">{count}</span>
      </p>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={voted}
      aria-label={`${voted ? t.unvote(song.title) : t.vote(song.title)} (${t.votes(count)})`}
      disabled={pending}
      onClick={() => {
        const next = !voted;
        setVoted(next);
        setCount((c) => c + (next ? 1 : -1));
        start(async () => {
          const res = await toggleVote(song.id);
          if (!res.ok || res.voted !== next) {
            setVoted(!next);
            setCount((c) => c + (next ? -1 : 1));
          }
        });
      }}
      className={cn(
        "flex min-h-14 min-w-14 shrink-0 flex-col items-center justify-center rounded-xl border px-2 transition-colors focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none",
        voted
          ? "border-dwor-moss bg-dwor-moss text-dwor-cream"
          : "border-dwor-ink/25 bg-white text-dwor-ink/80 hover:border-dwor-moss",
      )}
    >
      <ThumbsUp aria-hidden className={cn("size-5", voted && "fill-current")} />
      <span className="text-base font-semibold tabular-nums">{count}</span>
    </button>
  );
}
