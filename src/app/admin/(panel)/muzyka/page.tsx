import { FileSpreadsheet, Info, Printer } from "lucide-react";
import Link from "next/link";
import { AdminPage } from "@/components/admin/admin-page";
import { adminButton } from "@/components/admin/controls";
import { AdminSongList } from "@/components/admin/music/admin-song-list";
import { MusicTabs } from "@/components/admin/music/music-tabs";
import { AddSongButton } from "@/components/admin/music/song-dialog";
import { SongFilters, SongStats } from "@/components/admin/music/song-filters";
import {
  DEFAULT_VIEW,
  songsHref,
  type SongView,
} from "@/components/admin/music/song-view";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/dates";
import { deadlinePassed, getMusicSettings } from "@/lib/music/access";
import { getAdminSongs } from "@/lib/music/queries";
import {
  ADMIN_SONG_FILTERS,
  ADMIN_SONG_SORTS,
  DJ_STATUSES,
  SONG_KINDS,
} from "@/lib/validation/music";

const t = pl.admin.music;

export const metadata = { title: pl.admin.nav.music };

function pick<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

export default async function Page({
  searchParams,
}: PageProps<"/admin/muzyka">) {
  await requireAdmin();
  const sp = await searchParams;
  const view: SongView = {
    filter: pick(sp.status, ADMIN_SONG_FILTERS, DEFAULT_VIEW.filter),
    kind: pick(sp.kind, [...SONG_KINDS, "all"] as const, "all"),
    dj: pick(sp.dj, [...DJ_STATUSES, "all"] as const, "all"),
    sort: pick(sp.sort, ADMIN_SONG_SORTS, DEFAULT_VIEW.sort),
    q: typeof sp.q === "string" ? sp.q.slice(0, 100) : "",
  };
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  const [{ songs, stats, pages }, s] = await Promise.all([
    getAdminSongs({ ...view, page }),
    getMusicSettings(),
  ]);
  const total = stats.pending + stats.approved + stats.hidden;
  const notes: string[] = [];
  if (!s.enabled) notes.push(t.settingsOff.disabled);
  else {
    if (deadlinePassed(s) && s.deadline)
      notes.push(t.settingsOff.deadline(formatDateTime(s.deadline)));
    if (!s.public) notes.push(t.settingsOff.private);
    if (s.moderation) notes.push(t.settingsOff.moderation);
  }

  return (
    <AdminPage
      title={pl.admin.nav.music}
      description={t.description}
      actions={
        <>
          <Button asChild variant="outline" className={adminButton}>
            <Link href="/admin/muzyka/druk">
              <Printer aria-hidden />
              {t.print}
            </Link>
          </Button>
          <Button asChild variant="outline" className={adminButton}>
            <a href="/admin/muzyka/eksport.csv" download>
              <FileSpreadsheet aria-hidden />
              {t.export}
            </a>
          </Button>
          <AddSongButton />
        </>
      }
    >
      <MusicTabs active="requests" />

      {notes.length > 0 && (
        <div
          role="status"
          className="flex flex-col gap-1 rounded-xl border border-warning-border bg-warning-soft px-4 py-3 text-foreground sm:flex-row sm:items-center sm:gap-3"
        >
          <Info
            aria-hidden
            className="hidden size-5 shrink-0 text-warning sm:block"
          />
          <div className="flex-1 text-sm">
            {notes.map((n) => (
              <p key={n}>{n}</p>
            ))}
          </div>
          <Link
            href="/admin/ustawienia"
            className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 md:min-h-8"
          >
            {t.settingsOff.change}
          </Link>
        </div>
      )}

      <SongStats stats={stats} />

      {stats.flagged > 0 && (
        <p
          role="status"
          className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm"
        >
          {t.flaggedNote(stats.flagged)}
        </p>
      )}

      <div className="space-y-2">
        <SongFilters key={JSON.stringify(view)} view={view} stats={stats} />
        <AdminSongList
          songs={songs}
          page={page}
          pages={pages}
          hrefFor={{
            prev: page > 1 ? songsHref(view, page - 1) : null,
            next: page < pages ? songsHref(view, page + 1) : null,
          }}
          emptyText={total === 0 ? t.emptyAll : t.empty}
        />
      </div>
    </AdminPage>
  );
}
