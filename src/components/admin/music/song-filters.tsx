"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "cn";
import { adminButton, adminControl } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pl } from "@/content/pl";
import type { AdminSongStats } from "@/lib/music/queries";
import {
  ADMIN_SONG_FILTERS,
  ADMIN_SONG_SORTS,
  DJ_STATUSES,
  SONG_KINDS,
  type AdminSongFilter,
} from "@/lib/validation/music";
import { songsHref, type SongView } from "./song-view";

const t = pl.admin.music;

function countFor(f: AdminSongFilter, s: AdminSongStats): number {
  if (f === "all") return s.pending + s.approved + s.hidden;
  return s[f];
}

/** Headline figures above the list. */
export function SongStats({ stats }: { stats: AdminSongStats }) {
  const items = [
    { label: t.stats.pending, value: stats.pending, warn: stats.pending > 0 },
    { label: t.stats.approved, value: stats.approved },
    { label: t.stats.planned, value: stats.planned },
    { label: t.stats.played, value: stats.played },
    { label: t.stats.doNotPlay, value: stats.doNotPlay },
    { label: t.stats.votes, value: stats.votes },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border bg-card px-4 py-3 shadow-xs"
        >
          <dt className="text-sm text-muted-foreground">{item.label}</dt>
          <dd
            className={cn(
              "text-2xl font-semibold tabular-nums",
              item.warn && "text-primary",
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const select =
  "rounded-md border border-input bg-background px-2 shadow-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/** Status tabs (links), type / DJ status / sort selects and a search box; all in the URL. */
export function SongFilters({
  view,
  stats,
}: {
  view: SongView;
  stats: AdminSongStats;
}) {
  const router = useRouter();
  const [q, setQ] = useState(view.q);
  const go = (patch: Partial<SongView>) =>
    router.push(songsHref({ ...view, ...patch }));

  return (
    <div className="space-y-3">
      <nav aria-label={t.filters.label} className="-mx-1 overflow-x-auto px-1">
        <ul className="inline-flex gap-1 rounded-lg bg-muted p-1">
          {ADMIN_SONG_FILTERS.map((filter) => {
            const current = filter === view.filter;
            return (
              <li key={filter}>
                <Link
                  href={songsHref({ ...view, filter })}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "inline-flex h-11 items-center gap-2 rounded-md px-3 text-base font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:h-8 md:text-sm",
                    current && "bg-background text-foreground shadow-xs",
                  )}
                >
                  {t.filters[filter]}
                  <span className="text-muted-foreground tabular-nums">
                    {countFor(filter, stats)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-end">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex">
          <label className="grid gap-1 text-sm text-muted-foreground">
            {t.kindFilter}
            <select
              className={cn(adminControl, select, "text-foreground")}
              value={view.kind}
              onChange={(e) => go({ kind: e.target.value as SongView["kind"] })}
            >
              <option value="all">{t.any}</option>
              {SONG_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t.kind[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm text-muted-foreground">
            {t.djFilter}
            <select
              className={cn(adminControl, select, "text-foreground")}
              value={view.dj}
              onChange={(e) => go({ dj: e.target.value as SongView["dj"] })}
            >
              <option value="all">{t.any}</option>
              {DJ_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t.djStatusLabel[s]}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm text-muted-foreground">
            {t.sortLabel}
            <select
              className={cn(adminControl, select, "text-foreground")}
              value={view.sort}
              disabled={view.filter === "duplicates"}
              onChange={(e) => go({ sort: e.target.value as SongView["sort"] })}
            >
              {ADMIN_SONG_SORTS.map((s) => (
                <option key={s} value={s}>
                  {t.sort[s]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <form
          role="search"
          className="flex gap-2 lg:ml-auto lg:w-96"
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: q.trim().slice(0, 100) });
          }}
        >
          <label htmlFor="music-q" className="sr-only">
            {t.search}
          </label>
          <Input
            id="music-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.searchPlaceholder}
            className={adminControl}
          />
          <Button type="submit" variant="outline" className={adminButton}>
            <Search aria-hidden />
            <span className="sr-only sm:not-sr-only">{t.searchSubmit}</span>
          </Button>
          {view.q && (
            <Button asChild variant="ghost" className={adminButton}>
              <Link href={songsHref({ ...view, q: "" })}>
                <X aria-hidden />
                <span className="sr-only">{t.clearSearch}</span>
              </Link>
            </Button>
          )}
        </form>
      </div>
    </div>
  );
}
