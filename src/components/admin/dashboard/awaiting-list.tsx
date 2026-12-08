import { Phone } from "lucide-react";
import Link from "next/link";
import { pl } from "@/content/pl";
import type { DashboardData } from "@/lib/admin/dashboard";
import { formatDateTime } from "@/lib/dates";
import { DashboardEmpty, DashboardSection } from "./dashboard-section";

const t = pl.admin.dashboard.awaiting;

/** Households without an answer: never-opened first, so you know whom to call. */
export function AwaitingList({
  awaiting,
}: {
  awaiting: DashboardData["awaiting"];
}) {
  const more = awaiting.count > awaiting.rows.length;
  return (
    <DashboardSection
      id="awaiting"
      title={`${t.title} (${awaiting.count})`}
      action={
        awaiting.count > 0 && (
          <Link
            href="/admin/zaproszenia?status=awaiting"
            className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {more ? t.all(awaiting.count) : pl.admin.nav.invitations}
          </Link>
        )
      }
    >
      {awaiting.rows.length === 0 ? (
        <DashboardEmpty>{t.empty}</DashboardEmpty>
      ) : (
        <ul className="divide-y">
          {awaiting.rows.map((r) => (
            <li
              key={r.id}
              className="flex items-center gap-3 px-4 py-2.5 md:px-5"
            >
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/zaproszenia/${r.id}`}
                  className="inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline"
                >
                  {r.displayName}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {r.openCount > 0 && r.lastOpenedAt
                    ? t.opened(r.openCount, formatDateTime(r.lastOpenedAt))
                    : t.never}
                </p>
              </div>
              {r.phone && (
                <a
                  href={`tel:${r.phone}`}
                  aria-label={t.call(r.displayName)}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border text-primary transition-colors hover:bg-muted"
                >
                  <Phone aria-hidden className="size-4" />
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </DashboardSection>
  );
}
