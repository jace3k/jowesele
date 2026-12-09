import { LayoutGrid, Table2 } from "lucide-react";
import Link from "next/link";
import { cn } from "cn";
import { pl } from "@/content/pl";
import type { InvitationQuery, InvitationView } from "@/lib/admin/invitations";
import { listHref } from "./sort-header";

const t = pl.admin.invitations.view;

const views: { view: InvitationView; label: string; Icon: typeof Table2 }[] = [
  { view: "table", label: t.table, Icon: Table2 },
  { view: "groups", label: t.groups, Icon: LayoutGrid },
];

/** Table ↔ groups toggle; a link per view, so filters carry over and it works without JS. */
export function ViewSwitch({ query }: { query: InvitationQuery }) {
  return (
    <nav
      aria-label={t.label}
      className="inline-flex rounded-lg border bg-muted/60 p-0.5"
    >
      {views.map(({ view, label, Icon }) => {
        const active = query.view === view;
        return (
          <Link
            key={view}
            href={listHref(query, { view })}
            aria-current={active ? "page" : undefined}
            scroll={false}
            className={cn(
              "inline-flex h-11 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 md:h-8",
              active && "bg-card text-foreground shadow-xs",
            )}
          >
            <Icon aria-hidden className="size-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
