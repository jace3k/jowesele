import { Search, X } from "lucide-react";
import Link from "next/link";
import { cn } from "cn";
import { adminButton, adminControl } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pl } from "@/content/pl";
import type { AdminGuestbookStats } from "@/lib/guestbook/queries";
import {
  ADMIN_GUESTBOOK_FILTERS,
  type AdminGuestbookFilter,
} from "@/lib/validation/guestbook";

const t = pl.admin.guestbook;

function countFor(f: AdminGuestbookFilter, s: AdminGuestbookStats): number {
  if (f === "all") return s.pending + s.approved + s.hidden + s.sealed;
  return s[f];
}

export function guestbookHref(
  filter: AdminGuestbookFilter,
  q: string,
  page = 1,
): string {
  const sp = new URLSearchParams();
  if (filter !== "pending") sp.set("status", filter);
  if (q) sp.set("q", q);
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return qs ? `/admin/ksiega-gosci?${qs}` : "/admin/ksiega-gosci";
}

/** Headline figures above the list. */
export function GuestbookStats({ stats }: { stats: AdminGuestbookStats }) {
  const items = [
    { label: t.stats.pending, value: stats.pending, warn: stats.pending > 0 },
    { label: t.stats.approved, value: stats.approved },
    { label: t.stats.hidden, value: stats.hidden },
    { label: t.stats.sealed, value: stats.sealed },
    { label: t.stats.hearts, value: stats.hearts },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border bg-card px-4 py-3 shadow-xs last:col-span-2 sm:last:col-span-1"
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

/** Status tabs as links (`?status=`) plus a GET search form (`?q=`). */
export function GuestbookFilters({
  active,
  stats,
  q,
}: {
  active: AdminGuestbookFilter;
  stats: AdminGuestbookStats;
  q: string;
}) {
  return (
    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <nav aria-label={t.filters.label} className="-mx-1 overflow-x-auto px-1">
        <ul className="inline-flex gap-1 rounded-lg bg-muted p-1">
          {ADMIN_GUESTBOOK_FILTERS.map((filter) => {
            const current = filter === active;
            return (
              <li key={filter}>
                <Link
                  href={guestbookHref(filter, q)}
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
      <form
        role="search"
        action="/admin/ksiega-gosci"
        className="flex gap-2 xl:w-96"
      >
        {active !== "pending" && (
          <input type="hidden" name="status" value={active} />
        )}
        <label htmlFor="guestbook-q" className="sr-only">
          {t.search}
        </label>
        <Input
          id="guestbook-q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder={t.searchPlaceholder}
          className={adminControl}
        />
        <Button type="submit" variant="outline" className={adminButton}>
          <Search aria-hidden />
          <span className="sr-only sm:not-sr-only">{t.searchSubmit}</span>
        </Button>
        {q && (
          <Button asChild variant="ghost" className={adminButton}>
            <Link href={guestbookHref(active, "")}>
              <X aria-hidden />
              <span className="sr-only">{t.clearSearch}</span>
            </Link>
          </Button>
        )}
      </form>
    </div>
  );
}
