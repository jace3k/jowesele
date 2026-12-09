import { Inbox } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { pl } from "@/content/pl";
import { nightsWindow, parseNights } from "@/lib/accommodation-nights";
import {
  guestStatus,
  type GuestStatus,
  type InvitationDetail,
} from "@/lib/admin/invitations";
import { formatDateTime } from "@/lib/dates";
import {
  AddPlusOneForm,
  GuestPreferenceFields,
  LogisticsFields,
  PresenceAllButtons,
  PresenceControl,
  RemovePlusOneButton,
} from "./answer-controls";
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

/** The "Odpowiedzi" tab: the household's answers, editable by the couple. */
export function InvitationAnswers({
  inv,
  events,
}: {
  inv: InvitationDetail;
  /** All events in display order (the invited ones are picked from these). */
  events: { id: string; name: string; startsAt: Date }[];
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 md:px-5">
          <p className="text-sm text-muted-foreground">{a.editHint}</p>
          {invited.size > 0 && <PresenceAllButtons invitationId={inv.id} />}
        </div>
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
                  {g.isPlusOne && (
                    <RemovePlusOneButton invitationId={inv.id} name={name} />
                  )}
                </div>

                <div className="grid min-w-0 gap-5">
                  <div className="flex flex-wrap gap-x-6 gap-y-4">
                    {shown.map((ev) => {
                      const status = byEvent.get(ev.id) ?? "pending";
                      return (
                        <div key={ev.id} className="grid content-start gap-1.5">
                          <p className="text-sm font-medium">{ev.name}</p>
                          {invited.has(ev.id) ? (
                            <PresenceControl
                              invitationId={inv.id}
                              guestId={g.id}
                              eventId={ev.id}
                              label={a.presenceFor(name, ev.name)}
                              value={status}
                            />
                          ) : (
                            <GuestStatusBadge status={status} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <GuestPreferenceFields
                    invitationId={inv.id}
                    guestId={g.id}
                    isChild={g.isChild}
                    preferences={{
                      diet: prefs?.diet ?? "standard",
                      allergies: prefs?.allergies ?? "",
                      needsHighChair: prefs?.needsHighChair ?? false,
                      notes: prefs?.notes ?? "",
                    }}
                  />
                </div>
              </li>
            );
          })}
          {inv.allowPlusOne && !inv.guests.some((g) => g.isPlusOne) && (
            <li className="px-4 py-4 md:px-5">
              <AddPlusOneForm invitationId={inv.id} />
            </li>
          )}
        </ul>
      </Pane>

      <Pane title={a.logistics} className="p-4 md:p-5">
        <LogisticsFields
          invitationId={inv.id}
          nightOptions={nightsWindow(
            events.filter((e) => invited.has(e.id)).map((e) => e.startsAt),
          )}
          presetShown={!logistics && inv.defaultNeedsAccommodation}
          logistics={{
            needsAccommodation: logistics
              ? logistics.needsAccommodation
              : inv.defaultNeedsAccommodation,
            nights: parseNights(
              logistics
                ? logistics.accommodationNights
                : inv.defaultAccommodationNights,
            ),
            transport: logistics?.transport ?? null,
            rideSeatsOffered: logistics?.rideSeatsOffered ?? null,
            notes: logistics?.notes ?? "",
          }}
        />
      </Pane>
    </div>
  );
}
