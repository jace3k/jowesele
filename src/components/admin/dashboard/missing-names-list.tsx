import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { pl } from "@/content/pl";
import type { DashboardData, MissingNameRow } from "@/lib/admin/dashboard";
import { DashboardSection } from "./dashboard-section";

const t = pl.admin.dashboard.missingNames;

function guestText({ name, missing }: MissingNameRow["guests"][number]) {
  return missing === "both" ? t.unnamed : `${name} (${t.missing[missing]})`;
}

/** Guests without a first or last name, by invitation. Nothing when complete. */
export function MissingNamesList({
  missingNames,
}: {
  missingNames: DashboardData["missingNames"];
}) {
  if (missingNames.rows.length === 0) return null;
  return (
    <DashboardSection
      id="missing-names"
      title={`${t.title} (${missingNames.count})`}
    >
      <ul className="divide-y">
        {missingNames.rows.map((row) => (
          <li key={row.invitationId}>
            <Link
              href={`/admin/zaproszenia/${row.invitationId}`}
              className="flex min-h-12 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none md:px-5"
            >
              <span className="min-w-0 flex-1">
                <span className="font-medium">{row.displayName}</span>
                <span className="block text-sm text-muted-foreground">
                  {row.guests.map(guestText).join(", ")}
                </span>
              </span>
              <ChevronRight
                aria-hidden
                className="size-4 shrink-0 text-muted-foreground"
              />
            </Link>
          </li>
        ))}
      </ul>
    </DashboardSection>
  );
}
