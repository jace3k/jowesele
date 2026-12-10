import {
  Baby,
  FileSpreadsheet,
  Plus,
  SearchX,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { adminButton } from "@/components/admin/controls";
import { AdminPage } from "@/components/admin/admin-page";
import {
  GroupBoard,
  type BoardInvitation,
} from "@/components/admin/invitations/group-board";
import { GroupChip } from "@/components/admin/invitations/group-colors";
import { InvitationFilters } from "@/components/admin/invitations/invitation-filters";
import { InvitationRowActions } from "@/components/admin/invitations/invitation-row-actions";
import { InvitationsPdfLink } from "@/components/admin/invitations/pdf-link";
import { SortHeader } from "@/components/admin/invitations/sort-header";
import { InvitationStatusBadge } from "@/components/admin/invitations/status-badge";
import { ViewSwitch } from "@/components/admin/invitations/view-switch";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "cn";
import { pl } from "@/content/pl";
import {
  applyInvitationQuery,
  guestStatus,
  invitationTotals,
  listEvents,
  applyBoardQuery,
  listGroups,
  listSubgroups,
  listInvitations,
  parseInvitationQuery,
  type InvitationGroup,
  type InvitationListRow,
} from "@/lib/admin/invitations";
import { formatDateTime } from "@/lib/dates";
import { env } from "@/lib/env";
import { requireAdmin } from "@/lib/auth/session";

export const metadata = { title: pl.admin.nav.invitations };

const t = pl.admin.invitations;

const shortDate = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "Europe/Warsaw",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function Stat({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-xl border bg-card p-4 shadow-xs",
        className,
      )}
    >
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-display text-3xl font-semibold tabular-nums">
        {value}
      </p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Separator of the two figures in one tile. */
function Slash() {
  return <span className="mx-1 font-normal text-muted-foreground">/</span>;
}

function GuestsSummary({ row }: { row: InvitationListRow }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="inline-flex items-center gap-1.5 tabular-nums">
        <Users aria-hidden className="size-3.5 text-muted-foreground" />
        {row.guestCount}/{row.maxGuests}
        {row.allowPlusOne && (
          <UserPlus
            aria-label={pl.admin.invitations.form.allowPlusOne}
            className="size-3.5 text-muted-foreground"
          />
        )}
        {row.childCount > 0 && (
          <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
            <Baby aria-hidden className="size-3.5" />
            <span className="sr-only">{t.children(row.childCount)}</span>
            <span aria-hidden>{row.childCount}</span>
          </span>
        )}
      </span>
      {row.rsvpSubmittedAt && (
        <span className="text-xs text-muted-foreground">
          {t.attendingOf(row.attending, row.guestCount)}
        </span>
      )}
    </div>
  );
}

function Hotel({ row }: { row: InvitationListRow }) {
  const h = t.hotel;
  return (
    <div className="flex flex-col gap-0.5">
      <span className={row.hotelName ? "" : "text-muted-foreground"}>
        {row.hotelName ?? h.none}
      </span>
      <span className="text-xs text-muted-foreground">
        {row.needsHotel === null
          ? h.noAnswer
          : row.needsHotel
            ? h.needs(row.hotelGuests)
            : h.notNeeded}
      </span>
    </div>
  );
}

function RowGroup({
  group,
  className,
}: {
  group: InvitationGroup | undefined;
  className: string;
}) {
  if (!group) return null;
  return (
    <span className="block">
      <GroupChip name={group.name} color={group.color} className={className} />
    </span>
  );
}

function Opened({ row }: { row: InvitationListRow }) {
  if (!row.lastOpenedAt)
    return <span className="text-muted-foreground">{t.never}</span>;
  return (
    <span className="flex flex-col gap-0.5">
      <time
        dateTime={row.lastOpenedAt.toISOString()}
        title={formatDateTime(row.lastOpenedAt)}
      >
        {shortDate.format(row.lastOpenedAt)}
      </time>
      <span className="text-xs text-muted-foreground">
        {t.opens(row.openCount)}
      </span>
    </span>
  );
}

export default async function Page({
  searchParams,
}: PageProps<"/admin/zaproszenia">) {
  await requireAdmin();
  const query = parseInvitationQuery(await searchParams);
  const [all, events, groups, subgroups] = await Promise.all([
    listInvitations(),
    listEvents(),
    listGroups(),
    listSubgroups(),
  ]);
  const groupById = new Map(groups.map((g) => [g.id, g]));
  const rows =
    query.view === "groups"
      ? applyBoardQuery(all, query)
      : applyInvitationQuery(all, query);
  const totals = invitationTotals(all);
  const link = (token: string) => `${env.APP_URL}/g/${token}`;

  // The list's filters (not defaults), so the bulk PDF matches what is shown.
  const listSearch = new URLSearchParams(
    Object.entries({
      q: query.q,
      status: query.status === "all" ? "" : query.status,
      event: query.event ?? "",
      group: query.group ?? "",
      sort: query.sort === "name" ? "" : query.sort,
      dir: query.dir === "asc" ? "" : query.dir,
    }).filter(([, v]) => v),
  ).toString();

  const filtered =
    query.q !== "" ||
    query.status !== "all" ||
    query.event !== null ||
    query.group !== null;
  const group = (id: string | null) => (id ? groupById.get(id) : undefined);

  const addButton = (
    <Button asChild className={adminButton}>
      <Link
        href={
          query.group && groupById.has(query.group)
            ? `/admin/zaproszenia/nowe?group=${query.group}`
            : "/admin/zaproszenia/nowe"
        }
      >
        <Plus aria-hidden />
        {t.add}
      </Link>
    </Button>
  );

  return (
    <AdminPage
      title={pl.admin.nav.invitations}
      actions={
        <div className="flex flex-wrap gap-2">
          {all.length > 0 && (
            <>
              <Button asChild variant="outline" className={adminButton}>
                <a href="/admin/zaproszenia/eksport.csv" download>
                  <FileSpreadsheet aria-hidden />
                  {t.export}
                </a>
              </Button>
              <InvitationsPdfLink search={listSearch} count={rows.length} />
            </>
          )}
          {addButton}
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat
          label={t.stats.invitations}
          value={totals.invitations}
          hint={t.stats.responded(totals.responded, totals.invitations)}
        />
        <Stat
          label={`${t.stats.guests} / ${t.stats.guestsWithCompanions}`}
          value={
            <>
              {totals.guests}
              <Slash />
              {totals.guestsWithCompanions}
            </>
          }
          hint={t.stats.opened(totals.opened, totals.invitations)}
        />
        <Stat
          label={`${t.stats.attending} / ${t.stats.declined}`}
          value={
            <>
              <span className="text-success">{totals.attending}</span>
              <Slash />
              <span className="text-destructive">{totals.declined}</span>
            </>
          }
        />
        <Stat label={t.stats.pending} value={totals.pending} />
        <Stat
          className="max-lg:col-span-2"
          label={t.stats.hotel}
          value={
            <>
              {totals.hotelGuests}
              <Slash />
              {totals.hotelGuests + totals.hotelPresetGuests}
            </>
          }
          hint={t.stats.hotelHint(
            totals.hotelInvitations,
            totals.hotelPresetInvitations,
          )}
        />
      </div>

      {all.length === 0 ? (
        <Frame spacing="lg" dense>
          <FramePanel className="flex flex-col items-center gap-3 py-16 text-center">
            <IconTile variant="soft" size="lg" className="text-primary">
              <Users aria-hidden />
            </IconTile>
            <p className="text-lg font-medium">{t.emptyTitle}</p>
            <p className="max-w-sm text-muted-foreground">{t.emptyBody}</p>
            {addButton}
          </FramePanel>
        </Frame>
      ) : (
        <section aria-labelledby="inv-results" className="flex flex-col gap-4">
          <InvitationFilters
            query={query}
            events={events.map((e) => ({ id: e.id, name: e.name }))}
            groups={groups}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              id="inv-results"
              aria-live="polite"
              className="text-sm text-muted-foreground"
            >
              {t.results(rows.length, all.length)}
            </p>
            <ViewSwitch query={query} />
          </div>

          {query.view === "groups" && (rows.length > 0 || !filtered) ? (
            <GroupBoard
              groups={groups}
              subgroups={subgroups}
              showEmptyGroups={!filtered}
              groupSizes={Object.fromEntries(
                groups.map((g) => [
                  g.id,
                  all.filter((r) => r.groupId === g.id).length,
                ]),
              )}
              invitations={rows.map((r): BoardInvitation => ({
                id: r.id,
                displayName: r.displayName,
                token: r.token,
                link: link(r.token),
                groupId: r.groupId,
                subgroupId: r.subgroupId,
                status: r.status,
                responded: r.rsvpSubmittedAt !== null,
                guestCount: r.guestCount,
                maxGuests: r.maxGuests,
                attending: r.attending,
                declined: r.declined,
                pending: r.pending,
                guests: r.guestDetails.map((g) => ({
                  name: g.name,
                  status: guestStatus(
                    Object.values(g.statusByEvent).map((status) => ({
                      status,
                    })),
                  ),
                })),
              }))}
            />
          ) : rows.length === 0 ? (
            <Frame spacing="lg" dense>
              <FramePanel className="flex flex-col items-center gap-3 py-12 text-center">
                <IconTile variant="soft" size="lg" className="text-primary">
                  <SearchX aria-hidden />
                </IconTile>
                <p className="text-lg font-medium">{t.noResultsTitle}</p>
                <p className="max-w-sm text-muted-foreground">
                  {t.noResultsBody}
                </p>
              </FramePanel>
            </Frame>
          ) : (
            <>
              {/* Desktop: sortable table */}
              <Frame spacing="xs" dense className="hidden md:flex">
                <FramePanel className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <SortHeader
                          query={query}
                          sortKey="name"
                          className="pl-4"
                        />
                        <TableHead>{t.columns.hotel}</TableHead>
                        <SortHeader query={query} sortKey="guests" />
                        <SortHeader query={query} sortKey="status" />
                        <SortHeader query={query} sortKey="opened" />
                        <TableHead className="w-12 pr-4">
                          <span className="sr-only">{t.columns.actions}</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell className="max-w-80 py-3 pl-4 whitespace-normal">
                            <Link
                              href={`/admin/zaproszenia/${row.id}`}
                              className="font-medium underline-offset-4 hover:underline focus-visible:underline"
                            >
                              {row.displayName}
                            </Link>
                            <p className="truncate text-xs text-muted-foreground">
                              {row.guestNames.join(", ")}
                            </p>
                            <RowGroup
                              group={group(row.groupId)}
                              className="mt-1"
                            />
                          </TableCell>
                          <TableCell>
                            <Hotel row={row} />
                          </TableCell>
                          <TableCell>
                            <GuestsSummary row={row} />
                          </TableCell>
                          <TableCell>
                            <InvitationStatusBadge status={row.status} />
                          </TableCell>
                          <TableCell>
                            <Opened row={row} />
                          </TableCell>
                          <TableCell className="pr-4 text-right">
                            <InvitationRowActions
                              id={row.id}
                              displayName={row.displayName}
                              token={row.token}
                              link={link(row.token)}
                              groups={groups}
                              groupId={row.groupId}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </FramePanel>
              </Frame>

              {/* Mobile: cards */}
              <ul className="flex flex-col gap-3 md:hidden">
                {rows.map((row) => (
                  <li
                    key={row.id}
                    className="rounded-xl border bg-card p-4 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/admin/zaproszenia/${row.id}`}
                          className="flex min-h-11 items-center text-base font-medium underline-offset-4 hover:underline"
                        >
                          {row.displayName}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {row.guestNames.join(", ")}
                        </p>
                        <RowGroup
                          group={group(row.groupId)}
                          className="mt-1.5"
                        />
                      </div>
                      <InvitationRowActions
                        id={row.id}
                        displayName={row.displayName}
                        token={row.token}
                        link={link(row.token)}
                        groups={groups}
                        groupId={row.groupId}
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                      <InvitationStatusBadge status={row.status} />
                      <GuestsSummary row={row} />
                      <Hotel row={row} />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </AdminPage>
  );
}
