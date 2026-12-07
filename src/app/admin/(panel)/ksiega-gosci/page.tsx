import { FileSpreadsheet, Info, MonitorPlay, Printer } from "lucide-react";
import Link from "next/link";
import { adminButton } from "@/components/admin/controls";
import { AdminPage } from "@/components/admin/admin-page";
import { AddEntryDialog } from "@/components/admin/guestbook/add-entry-dialog";
import { EntryList } from "@/components/admin/guestbook/entry-list";
import {
  GuestbookFilters,
  GuestbookStats,
  guestbookHref,
} from "@/components/admin/guestbook/guestbook-filters";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";
import { requireAdmin } from "@/lib/auth/session";
import { getGuestbookSettings } from "@/lib/guestbook/access";
import { getAdminEntries } from "@/lib/guestbook/queries";
import {
  ADMIN_GUESTBOOK_FILTERS,
  type AdminGuestbookFilter,
} from "@/lib/validation/guestbook";

const t = pl.admin.guestbook;

export const metadata = { title: pl.admin.nav.guestbook };

export default async function Page({
  searchParams,
}: PageProps<"/admin/ksiega-gosci">) {
  await requireAdmin();
  const sp = await searchParams;
  const filter: AdminGuestbookFilter = ADMIN_GUESTBOOK_FILTERS.includes(
    sp.status as AdminGuestbookFilter,
  )
    ? (sp.status as AdminGuestbookFilter)
    : "pending";
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  const [{ entries, stats, pages }, s] = await Promise.all([
    getAdminEntries(filter, q, page),
    getGuestbookSettings(),
  ]);
  const total = stats.pending + stats.approved + stats.hidden + stats.sealed;
  const notes: string[] = [];
  if (!s.enabled) notes.push(t.settingsOff.disabled);
  else {
    if (!s.public) notes.push(t.settingsOff.private);
    if (!s.moderation) notes.push(t.settingsOff.noModeration);
  }

  return (
    <AdminPage
      title={pl.admin.nav.guestbook}
      description={t.description}
      actions={
        <>
          <Button asChild variant="outline" className={adminButton}>
            <a href="/admin/ksiega-gosci/pokaz" target="_blank" rel="noopener">
              <MonitorPlay aria-hidden />
              {t.wall}
            </a>
          </Button>
          <Button asChild variant="outline" className={adminButton}>
            <Link href="/admin/ksiega-gosci/druk">
              <Printer aria-hidden />
              {t.keepsake}
            </Link>
          </Button>
          <Button asChild variant="outline" className={adminButton}>
            <a href="/admin/ksiega-gosci/eksport.csv" download>
              <FileSpreadsheet aria-hidden />
              {t.export}
            </a>
          </Button>
          <AddEntryDialog />
        </>
      }
    >
      {notes.length > 0 && (
        <div
          role="status"
          className="flex flex-col gap-1 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 sm:flex-row sm:items-center sm:gap-3 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <Info aria-hidden className="hidden size-5 shrink-0 sm:block" />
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

      <GuestbookStats stats={stats} />

      {stats.flagged > 0 && (
        <p
          role="status"
          className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm"
        >
          {t.flaggedNote(stats.flagged)}
        </p>
      )}

      <div className="space-y-2">
        <GuestbookFilters active={filter} stats={stats} q={q} />
        <EntryList
          entries={entries}
          page={page}
          pages={pages}
          hrefFor={{
            prev: page > 1 ? guestbookHref(filter, q, page - 1) : null,
            next: page < pages ? guestbookHref(filter, q, page + 1) : null,
          }}
          emptyText={total === 0 ? t.emptyAll : t.empty}
        />
      </div>
    </AdminPage>
  );
}
