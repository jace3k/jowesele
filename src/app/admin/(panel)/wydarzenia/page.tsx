import { CalendarHeart, Clock, Mails, MapPin, Plus, Users } from "lucide-react";
import Link from "next/link";
import { adminButton } from "@/components/admin/controls";
import { AdminPage } from "@/components/admin/admin-page";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";
import {
  eventWhen,
  listEventsOverview,
  type EventOverviewRow,
} from "@/lib/admin/events";
import type { EventTotals } from "@/lib/admin/events";
import { requireAdmin } from "@/lib/auth/session";

export const metadata = { title: pl.admin.nav.events };

const t = pl.admin.events;
const s = t.guests.status;

const dayFmt = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "Europe/Warsaw",
  day: "numeric",
});
const monthFmt = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "Europe/Warsaw",
  month: "short",
});

/** Attending / declined / pending as one bar, with the figures as text. */
function AnswerBar({ totals }: { totals: EventTotals }) {
  const parts = [
    { key: "attending", n: totals.attending, tone: "bg-success" },
    { key: "declined", n: totals.declined, tone: "bg-destructive" },
    { key: "pending", n: totals.pending, tone: "bg-muted-foreground/30" },
  ] as const;
  return (
    <div className="grid gap-2">
      {totals.guests > 0 && (
        <div
          aria-hidden
          className="flex h-2 overflow-hidden rounded-full bg-muted"
        >
          {parts.map(
            (p) =>
              p.n > 0 && (
                <span
                  key={p.key}
                  className={p.tone}
                  style={{ width: `${(p.n / totals.guests) * 100}%` }}
                />
              ),
          )}
        </div>
      )}
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm tabular-nums">
        <span className="text-success">
          {totals.attending} {s.attending}
        </span>
        <span className="text-destructive">
          {totals.declined} {s.declined}
        </span>
        <span className="text-muted-foreground">
          {totals.pending} {s.pending}
        </span>
      </p>
    </div>
  );
}

function EventCard({
  event,
  invitationCount,
}: {
  event: EventOverviewRow;
  invitationCount: number;
}) {
  const when = eventWhen(event.startsAt, event.endsAt);
  return (
    <li className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-xs md:flex-row md:items-start md:gap-6 md:p-5">
      <div className="flex items-start gap-4 md:flex-1">
        <div
          aria-hidden
          className="flex w-14 shrink-0 flex-col items-center rounded-lg border bg-muted/40 py-1.5"
        >
          <span className="font-display text-2xl leading-none font-semibold tabular-nums">
            {dayFmt.format(event.startsAt)}
          </span>
          <span className="text-xs text-muted-foreground uppercase">
            {monthFmt.format(event.startsAt).replace(".", "")}
          </span>
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Link
            href={`/admin/wydarzenia/${event.id}`}
            className="w-fit text-lg font-semibold underline-offset-4 hover:underline focus-visible:underline"
          >
            {event.name}
          </Link>
          <p className="flex items-start gap-2 text-sm">
            <Clock
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            />
            <span>
              <span>{when.day}</span>
              <span className="text-muted-foreground">
                {" "}
                · <span className="whitespace-nowrap">{when.time}</span>
              </span>
            </span>
          </p>
          <p className="flex items-start gap-2 text-sm">
            <MapPin
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            />
            <span>
              {event.venueName}
              <span className="block text-muted-foreground">
                {event.address}
              </span>
            </span>
          </p>
        </div>
      </div>

      <div className="grid gap-3 border-t pt-4 md:w-72 md:border-t-0 md:border-l md:pt-0 md:pl-6">
        <p className="text-sm">
          <span className="font-medium">
            {t.guestsInvited(event.totals.guests)}
          </span>
          <span className="text-muted-foreground">
            {" "}
            · {t.invitedOf(event.totals.invitations, invitationCount)}
          </span>
        </p>
        <AnswerBar totals={event.totals} />
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm" className={adminButton}>
            <Link href={`/admin/wydarzenia/${event.id}?tab=goscie`}>
              <Users aria-hidden />
              {t.tabs.guests}
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className={adminButton}>
            <Link href={`/admin/zaproszenia?event=${event.id}`}>
              <Mails aria-hidden />
              {t.showInvitations}
            </Link>
          </Button>
        </div>
      </div>
    </li>
  );
}

export default async function Page() {
  await requireAdmin();
  const { events, invitationCount } = await listEventsOverview();

  const addButton = (
    <Button asChild className={adminButton}>
      <Link href="/admin/wydarzenia/nowe">
        <Plus aria-hidden />
        {t.add}
      </Link>
    </Button>
  );

  return (
    <AdminPage
      title={pl.admin.nav.events}
      description={t.description}
      actions={addButton}
    >
      {events.length === 0 ? (
        <Frame spacing="lg" dense>
          <FramePanel className="flex flex-col items-center gap-3 py-16 text-center">
            <IconTile variant="soft" size="lg" className="text-primary">
              <CalendarHeart aria-hidden />
            </IconTile>
            <p className="text-lg font-medium">{t.emptyTitle}</p>
            <p className="max-w-sm text-muted-foreground">{t.emptyBody}</p>
            {addButton}
          </FramePanel>
        </Frame>
      ) : (
        <ol className="flex flex-col gap-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              invitationCount={invitationCount}
            />
          ))}
        </ol>
      )}
    </AdminPage>
  );
}
