import { BedDouble, Car, Inbox, MessageSquareQuote } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "cn";
import { IconTile } from "@/components/reui/icon-tile";
import { Badge } from "@/components/ui/badge";
import { pl } from "@/content/pl";
import { describeNights } from "@/lib/accommodation-nights";
import {
  guestStatus,
  type GuestStatus,
  type InvitationDetail,
} from "@/lib/admin/invitations";
import { formatDateTime } from "@/lib/dates";
import { GuestStatusBadge } from "./status-badge";

const t = pl.admin.invitations;
const a = t.answers;

function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-card p-4 shadow-xs">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={cn("font-display text-3xl font-semibold tabular-nums", tone)}
      >
        {value}
      </p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Pane({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className="rounded-xl border bg-card shadow-xs">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b px-4 py-3 md:px-5">
        <h2 className="text-base font-semibold">{title}</h2>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </header>
      <div className={className}>{children}</div>
    </section>
  );
}

function Item({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid content-start gap-1", className)}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

const none = <span className="text-muted-foreground">{a.none}</span>;

/** The "Odpowiedzi" tab: what the household answered, read-only. */
export function InvitationAnswers({
  inv,
  events,
}: {
  inv: InvitationDetail;
  /** All events in display order (the invited ones are picked from these). */
  events: { id: string; name: string }[];
}) {
  const invited = new Set(inv.events.map((e) => e.eventId));
  const answeredEvents = new Set(
    inv.guests.flatMap((g) => g.rsvps.map((r) => r.eventId)),
  );
  // Invited events, plus any an answer still points to after un-inviting.
  const shown = events.filter(
    (e) => invited.has(e.id) || answeredEvents.has(e.id),
  );

  const statuses = inv.guests.map((g) => guestStatus(g.rsvps));
  const count = (s: GuestStatus) => statuses.filter((x) => x === s).length;
  const logistics = inv.logistics;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label={t.stats.attending}
          value={count("attending")}
          tone="text-success"
          hint={a.ofGuests(inv.guests.length)}
        />
        <Stat
          label={t.stats.declined}
          value={count("declined")}
          tone="text-destructive"
        />
        <Stat label={t.stats.pending} value={count("pending")} />
        <Stat
          label={a.opened}
          value={inv.openCount}
          hint={
            inv.lastOpenedAt
              ? a.lastOpened(formatDateTime(inv.lastOpenedAt))
              : a.neverOpened
          }
        />
      </div>

      <Pane
        title={a.guests}
        description={
          inv.rsvpSubmittedAt
            ? a.submittedAt(formatDateTime(inv.rsvpSubmittedAt))
            : a.notSubmitted
        }
      >
        {!inv.rsvpSubmittedAt && (
          <div className="flex items-center gap-3 border-b bg-muted/40 px-4 py-3 text-sm text-muted-foreground md:px-5">
            <Inbox aria-hidden className="size-4 shrink-0" />
            {inv.openCount > 0 ? a.openedNoAnswer : a.notOpened}
          </div>
        )}
        <ul className="divide-y">
          {inv.guests.map((g, i) => {
            const name =
              [g.firstName, g.lastName].filter(Boolean).join(" ") ||
              t.form.guest(i + 1);
            const byEvent = new Map(g.rsvps.map((r) => [r.eventId, r.status]));
            const prefs = g.preferences;
            return (
              <li
                key={g.id}
                className="grid gap-4 px-4 py-4 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-8 md:px-5"
              >
                <div className="flex flex-col items-start gap-2">
                  <span className="font-medium">{name}</span>
                  <div className="flex flex-wrap gap-1.5">
                    <GuestStatusBadge status={statuses[i] ?? "pending"} />
                    {g.isPlusOne && (
                      <Badge variant="secondary">{t.form.plusOne}</Badge>
                    )}
                    {g.isChild && (
                      <Badge variant="outline">
                        {g.childAge === null
                          ? t.form.isChild
                          : a.childAge(g.childAge)}
                      </Badge>
                    )}
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-3">
                  {shown.map((ev) => (
                    <Item key={ev.id} label={ev.name}>
                      <GuestStatusBadge
                        status={byEvent.get(ev.id) ?? "pending"}
                      />
                    </Item>
                  ))}
                  <Item label={a.diet}>
                    {prefs ? pl.rsvp.diets[prefs.diet] : none}
                  </Item>
                  <Item label={a.allergies}>
                    {prefs?.allergies ? (
                      <span className="whitespace-pre-line">
                        {prefs.allergies}
                      </span>
                    ) : (
                      none
                    )}
                  </Item>
                  {g.isChild && (
                    <Item label={a.highChair}>
                      {prefs ? (prefs.needsHighChair ? a.yes : a.no) : none}
                    </Item>
                  )}
                  {prefs?.notes && (
                    <Item label={a.guestNotes} className="col-span-full">
                      <span className="whitespace-pre-line">{prefs.notes}</span>
                    </Item>
                  )}
                </dl>
              </li>
            );
          })}
        </ul>
      </Pane>

      <Pane title={a.logistics} className="p-4 md:p-5">
        {logistics ? (
          <div className="grid gap-5">
            <dl className="grid gap-4 sm:grid-cols-2">
              <LogisticsItem
                icon={<BedDouble aria-hidden />}
                label={a.accommodation}
              >
                {logistics.needsAccommodation
                  ? (describeNights(logistics.accommodationNights) ?? a.yes)
                  : a.noAccommodation}
              </LogisticsItem>
              <LogisticsItem icon={<Car aria-hidden />} label={a.transport}>
                {logistics.transport ? (
                  <>
                    {pl.rsvp.transports[logistics.transport]}
                    {logistics.transport === "offer_ride" &&
                      logistics.rideSeatsOffered !== null && (
                        <span className="block text-muted-foreground">
                          {a.seats(logistics.rideSeatsOffered)}
                        </span>
                      )}
                  </>
                ) : (
                  none
                )}
              </LogisticsItem>
            </dl>
            {logistics.notes && (
              <figure className="flex gap-3 rounded-lg border bg-muted/40 p-3">
                <MessageSquareQuote
                  aria-hidden
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                />
                <div className="grid gap-1">
                  <figcaption className="text-xs text-muted-foreground">
                    {a.householdNotes}
                  </figcaption>
                  <blockquote className="text-sm whitespace-pre-line">
                    {logistics.notes}
                  </blockquote>
                </div>
              </figure>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{a.noLogistics}</p>
        )}
      </Pane>
    </div>
  );
}

function LogisticsItem({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <IconTile variant="soft" size="sm" className="text-primary">
        {icon}
      </IconTile>
      <div className="grid gap-0.5">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="text-sm">{children}</dd>
      </div>
    </div>
  );
}
