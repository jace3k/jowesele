import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { events } from "@/db/schema";
import {
  formatDate,
  formatDayMonth,
  formatTime,
  formatWeekday,
  warsawIsoDay,
} from "@/lib/dates";
import { foldText } from "@/lib/text";
import type { GuestStatus } from "./invitations";

/** "sobota, 4 września 2027" and "15:00–16:00" (or "17:00 – 5 września, 04:00"). */
export function eventWhen(startsAt: Date, endsAt: Date | null) {
  const weekday = formatWeekday(startsAt);
  const day = `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${formatDate(startsAt)}`;
  if (!endsAt) return { day, time: formatTime(startsAt) };
  const sameDay = warsawIsoDay(startsAt) === warsawIsoDay(endsAt);
  return {
    day,
    time: sameDay
      ? `${formatTime(startsAt)}–${formatTime(endsAt)}`
      : `${formatTime(startsAt)} – ${formatDayMonth(endsAt)}, ${formatTime(endsAt)}`,
  };
}

/** Every invitation with its invited events and per-event answers (≤ ~150 rows). */
async function loadInvitations() {
  return db.query.invitations.findMany({
    columns: { id: true, displayName: true, rsvpSubmittedAt: true },
    orderBy: (i, { asc }) => [asc(i.displayName)],
    with: {
      guests: {
        orderBy: (g, { asc }) => [asc(g.sortOrder), asc(g.createdAt)],
        columns: {
          id: true,
          firstName: true,
          lastName: true,
          isChild: true,
          isPlusOne: true,
        },
        with: { rsvps: { columns: { eventId: true, status: true } } },
      },
      events: { columns: { eventId: true } },
    },
  });
}

type LoadedInvitation = Awaited<ReturnType<typeof loadInvitations>>[number];

/** A guest's answer for one event ("pending" when not answered yet). */
const answerFor = (
  guest: LoadedInvitation["guests"][number],
  eventId: string,
): GuestStatus =>
  guest.rsvps.find((r) => r.eventId === eventId)?.status ?? "pending";

export type EventTotals = {
  invitations: number;
  guests: number;
  children: number;
  attending: number;
  attendingChildren: number;
  declined: number;
  pending: number;
};

function totalsFor(rows: LoadedInvitation[], eventId: string): EventTotals {
  const totals: EventTotals = {
    invitations: 0,
    guests: 0,
    children: 0,
    attending: 0,
    attendingChildren: 0,
    declined: 0,
    pending: 0,
  };
  for (const inv of rows) {
    if (!inv.events.some((e) => e.eventId === eventId)) continue;
    totals.invitations++;
    for (const g of inv.guests) {
      totals.guests++;
      if (g.isChild) totals.children++;
      const status = answerFor(g, eventId);
      totals[status]++;
      if (status === "attending" && g.isChild) totals.attendingChildren++;
    }
  }
  return totals;
}

const eventColumns = {
  id: events.id,
  name: events.name,
  startsAt: events.startsAt,
  endsAt: events.endsAt,
  venueName: events.venueName,
  address: events.address,
  mapUrl: events.mapUrl,
};

/** Events in date order, each with who is invited and how they answered. */
export async function listEventsOverview() {
  const [rows, invitations] = await Promise.all([
    db
      .select(eventColumns)
      .from(events)
      .orderBy(asc(events.startsAt), asc(events.sortOrder)),
    loadInvitations(),
  ]);
  return {
    invitationCount: invitations.length,
    events: rows.map((e) => ({ ...e, totals: totalsFor(invitations, e.id) })),
  };
}

export type EventOverviewRow = Awaited<
  ReturnType<typeof listEventsOverview>
>["events"][number];

/** One event for the edit page, with every invitation and its answers to it. */
export async function getEventDetail(id: string) {
  const [event, invitations] = await Promise.all([
    db.query.events.findFirst({ where: eq(events.id, id) }),
    loadInvitations(),
  ]);
  if (!event) return null;

  const rows = invitations.map((inv) => {
    const guests = inv.guests.map((g) => ({
      id: g.id,
      name: [g.firstName, g.lastName].filter(Boolean).join(" "),
      isChild: g.isChild,
      isPlusOne: g.isPlusOne,
      status: answerFor(g, id),
    }));
    return {
      id: inv.id,
      displayName: inv.displayName,
      invited: inv.events.some((e) => e.eventId === id),
      submitted: inv.rsvpSubmittedAt !== null,
      /** Answers to this event that un-inviting would delete. */
      answered: guests.some((g) => g.status !== "pending"),
      guests,
      searchText: foldText(
        [inv.displayName, ...guests.map((g) => g.name)].join(" "),
      ),
    };
  });

  return { event, invitations: rows, totals: totalsFor(invitations, id) };
}

export type EventDetail = NonNullable<
  Awaited<ReturnType<typeof getEventDetail>>
>;
export type EventInvitationRow = EventDetail["invitations"][number];
