import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import Link from "next/link";
import { cn } from "cn";
import { TableHead } from "@/components/ui/table";
import { pl } from "@/content/pl";
import type { InvitationQuery, SortKey } from "@/lib/admin/invitations";

/** Builds a list URL from the current query with some keys replaced. */
export function listHref(
  query: InvitationQuery,
  patch: Partial<InvitationQuery>,
): string {
  const next = { ...query, ...patch };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.status !== "all") params.set("status", next.status);
  if (next.event) params.set("event", next.event);
  if (next.group) params.set("group", next.group);
  if (next.sort !== "name") params.set("sort", next.sort);
  if (next.dir !== "asc") params.set("dir", next.dir);
  if (next.view === "groups") params.set("widok", "grupy");
  const qs = params.toString();
  return qs ? `/admin/zaproszenia?${qs}` : "/admin/zaproszenia";
}

/** Column header that toggles sort through a link (works without JS). */
export function SortHeader({
  query,
  sortKey,
  className,
}: {
  query: InvitationQuery;
  sortKey: SortKey;
  className?: string;
}) {
  const label = pl.admin.invitations.columns[sortKey];
  const active = query.sort === sortKey;
  const dir = active && query.dir === "asc" ? "desc" : "asc";
  const Icon = !active
    ? ArrowUpDown
    : query.dir === "asc"
      ? ArrowUp
      : ArrowDown;
  return (
    <TableHead
      aria-sort={
        active ? (query.dir === "asc" ? "ascending" : "descending") : "none"
      }
      className={className}
    >
      <Link
        href={listHref(query, { sort: sortKey, dir })}
        scroll={false}
        className={cn(
          "-mx-2 inline-flex h-9 items-center gap-1.5 rounded-md px-2 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          !active && "text-muted-foreground",
        )}
      >
        {label}
        <Icon aria-hidden className="size-3.5" />
      </Link>
    </TableHead>
  );
}
