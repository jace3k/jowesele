"use client";

import { Heart } from "lucide-react";
import { useState, useTransition } from "react";
import { cn } from "cn";
import { loadWallPage, toggleHeart } from "@/app/(guest)/ksiega-gosci/actions";
import { pl } from "@/content/pl";
import type { WallEntry, WallPage } from "@/lib/guestbook/queries";
import { EntryCard } from "./entry-card";
import { guestTextButton } from "./styles";

const t = pl.guestbook;

/** Approved entries from everyone, with hearts and "Pokaż więcej". */
export function GuestbookWall({
  initial,
  canHeart,
}: {
  initial: WallPage;
  /** Household sessions may heart; table sessions and admins only see counts. */
  canHeart: boolean;
}) {
  const [entries, setEntries] = useState(initial.entries);
  const [page, setPage] = useState(initial.page);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [loading, start] = useTransition();

  // A server refresh (new entry, edit) hands in a new first page.
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setEntries(initial.entries);
    setPage(initial.page);
    setHasMore(initial.hasMore);
  }

  const more = () =>
    start(async () => {
      const next = await loadWallPage(page + 1);
      if (!next) return;
      setEntries((cur) => {
        const known = new Set(cur.map((e) => e.id));
        return [...cur, ...next.entries.filter((e) => !known.has(e.id))];
      });
      setPage(next.page);
      setHasMore(next.hasMore);
    });

  if (entries.length === 0) {
    return <p className="text-lg text-dwor-ink/80">{t.empty}</p>;
  }

  return (
    <>
      <ul className="space-y-4">
        {entries.map((entry) => (
          <li key={entry.id}>
            <EntryCard
              entry={entry}
              footer={<HeartButton entry={entry} enabled={canHeart} />}
            />
          </li>
        ))}
      </ul>
      {hasMore && (
        <button
          type="button"
          onClick={more}
          disabled={loading}
          className={cn(guestTextButton, "mx-auto")}
        >
          {loading ? pl.common.loading : t.loadMore}
        </button>
      )}
    </>
  );
}

function HeartButton({
  entry,
  enabled,
}: {
  entry: WallEntry;
  enabled: boolean;
}) {
  const [hearted, setHearted] = useState(entry.hearted);
  const [count, setCount] = useState(entry.hearts);
  const [pending, start] = useTransition();

  if (!enabled) {
    return count > 0 ? (
      <p className="flex items-center gap-2 text-base text-dwor-ink/70">
        <Heart aria-hidden className="size-5 fill-dwor-gold text-dwor-gold" />
        {t.hearts(count)}
      </p>
    ) : null;
  }

  return (
    <button
      type="button"
      aria-pressed={hearted}
      aria-label={
        hearted ? t.unheart(entry.authorName) : t.heart(entry.authorName)
      }
      disabled={pending}
      onClick={() => {
        const next = !hearted;
        setHearted(next);
        setCount((c) => c + (next ? 1 : -1));
        start(async () => {
          const res = await toggleHeart(entry.id);
          if (!res.ok || res.hearted !== next) {
            setHearted(!next);
            setCount((c) => c + (next ? -1 : 1));
          }
        });
      }}
      className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-base font-semibold text-dwor-ink/80 hover:bg-dwor-cream focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none"
    >
      <Heart
        aria-hidden
        className={cn(
          "size-6 transition-transform",
          hearted ? "scale-110 fill-red-700 text-red-700" : "text-dwor-ink/60",
        )}
      />
      <span className="tabular-nums">{count}</span>
    </button>
  );
}
