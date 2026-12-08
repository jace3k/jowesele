import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  CircleSlash,
  CircleX,
} from "lucide-react";
import Link from "next/link";
import { cn } from "cn";
import { adminButton } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { pl } from "@/content/pl";
import type { NotificationLogRow } from "@/lib/admin/notifications";
import { formatDateTime } from "@/lib/dates";
import { formatPhone } from "@/lib/phone";
import { LOG_FILTERS, type LogFilter } from "@/lib/validation/notifications";

const t = pl.admin.notifications.log;

const statusStyles = {
  queued: {
    tone: "border-border bg-muted text-muted-foreground",
    Icon: CircleDashed,
  },
  sent: {
    tone: "border-success-border bg-success-soft text-success",
    Icon: CircleCheck,
  },
  failed: {
    tone: "border-destructive-border bg-destructive-soft text-destructive",
    Icon: CircleX,
  },
  skipped: {
    tone: "border-border bg-muted text-muted-foreground",
    Icon: CircleSlash,
  },
} as const;

function StatusPill({ status }: { status: NotificationLogRow["status"] }) {
  const { tone, Icon } = statusStyles[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap [&>svg]:size-3.5 [&>svg]:shrink-0",
        tone,
      )}
    >
      <Icon aria-hidden />
      {t.status[status]}
    </span>
  );
}

const href = (filter: LogFilter, page = 1) => {
  const sp = new URLSearchParams();
  if (filter !== "all") sp.set("status", filter);
  if (page > 1) sp.set("page", String(page));
  const q = sp.toString();
  return `/admin/powiadomienia${q ? `?${q}` : ""}#historia`;
};

function Guest({ row }: { row: NotificationLogRow }) {
  return row.guestName && row.invitationId ? (
    <Link
      href={`/admin/zaproszenia/${row.invitationId}`}
      className="font-medium underline-offset-4 hover:underline focus-visible:underline"
    >
      {row.guestName}
    </Link>
  ) : (
    <span className="text-muted-foreground italic">{t.deletedGuest}</span>
  );
}

const recipientText = (row: NotificationLogRow) =>
  row.channel === "sms" && row.recipient
    ? formatPhone(row.recipient)
    : row.recipient || "—";

/** Skip reasons are stored in English; failures keep the provider's text. */
const errorText = (row: NotificationLogRow) =>
  row.error ? (t.reasons[row.error] ?? row.error) : null;

/** notification_log, newest first: status filter, table (desktop) or list (phone), paging. */
export function NotificationLog({
  rows,
  filter,
  page,
  pages,
}: {
  rows: NotificationLogRow[];
  filter: LogFilter;
  page: number;
  pages: number;
}) {
  const channel = pl.admin.notifications.compose.channelLabels;
  return (
    <section
      id="historia"
      className="grid scroll-mt-20 gap-4 rounded-xl border bg-card p-4 md:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold">{t.title}</h2>
        <nav aria-label={t.filtersLabel} className="flex flex-wrap gap-2">
          {LOG_FILTERS.map((f) => (
            <Button
              key={f}
              asChild
              size="sm"
              variant={f === filter ? "default" : "outline"}
              className={adminButton}
            >
              <Link
                href={href(f)}
                aria-current={f === filter ? "page" : undefined}
                scroll={false}
              >
                {t.filters[f]}
              </Link>
            </Button>
          ))}
        </nav>
      </div>

      {rows.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">
          {filter === "all" ? t.empty : t.emptyFiltered}
        </p>
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t.columns.when}</TableHead>
                  <TableHead>{t.columns.guest}</TableHead>
                  <TableHead>{t.columns.template}</TableHead>
                  <TableHead>{t.columns.channel}</TableHead>
                  <TableHead>{t.columns.recipient}</TableHead>
                  <TableHead>{t.columns.status}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {formatDateTime(row.createdAt)}
                    </TableCell>
                    <TableCell>
                      <Guest row={row} />
                    </TableCell>
                    <TableCell>
                      {t.templates[row.template] ?? row.template}
                    </TableCell>
                    <TableCell>{channel[row.channel]}</TableCell>
                    <TableCell className="max-w-56 truncate">
                      {recipientText(row)}
                    </TableCell>
                    <TableCell className="max-w-72 whitespace-normal">
                      <StatusPill status={row.status} />
                      {errorText(row) && (
                        <p className="mt-1 text-xs break-words text-muted-foreground">
                          {errorText(row)}
                        </p>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="grid gap-2 md:hidden">
            {rows.map((row) => (
              <li
                key={row.id}
                className="grid gap-1 rounded-lg border p-3 text-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <Guest row={row} />
                  <StatusPill status={row.status} />
                </div>
                <p>
                  {t.templates[row.template] ?? row.template} ·{" "}
                  {channel[row.channel]}
                </p>
                <p className="truncate text-muted-foreground">
                  {recipientText(row)}
                </p>
                {errorText(row) && (
                  <p className="text-xs break-words text-muted-foreground">
                    {errorText(row)}
                  </p>
                )}
                <p className="text-xs text-muted-foreground tabular-nums">
                  {formatDateTime(row.createdAt)}
                </p>
              </li>
            ))}
          </ul>

          {pages > 1 && (
            <nav className="flex items-center justify-between gap-2">
              <Button
                asChild={page > 1}
                variant="outline"
                size="sm"
                className={adminButton}
                disabled={page <= 1}
              >
                {page > 1 ? (
                  <Link href={href(filter, page - 1)} scroll={false}>
                    <ChevronLeft aria-hidden />
                    {t.newer}
                  </Link>
                ) : (
                  <span>
                    <ChevronLeft aria-hidden />
                    {t.newer}
                  </span>
                )}
              </Button>
              <span className="text-sm text-muted-foreground">
                {t.page(page, pages)}
              </span>
              <Button
                asChild={page < pages}
                variant="outline"
                size="sm"
                className={adminButton}
                disabled={page >= pages}
              >
                {page < pages ? (
                  <Link href={href(filter, page + 1)} scroll={false}>
                    {t.older}
                    <ChevronRight aria-hidden />
                  </Link>
                ) : (
                  <span>
                    {t.older}
                    <ChevronRight aria-hidden />
                  </span>
                )}
              </Button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
