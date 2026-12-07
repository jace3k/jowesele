import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { events, scheduleItems } from "@/db/schema";

/**
 * Public timeline for /plan: only steps marked visible to guests, and only
 * public columns (never private notes or helpers). `eventIds` is the
 * invitation's events, or "all" for the shared wedding-day table QR.
 */
export async function getGuestPlan(eventIds: string[] | "all") {
  if (eventIds !== "all" && eventIds.length === 0) return [];
  const eventFilter =
    eventIds === "all" ? undefined : inArray(events.id, eventIds);

  const [eventRows, itemRows] = await Promise.all([
    db
      .select({
        id: events.id,
        name: events.name,
        startsAt: events.startsAt,
        venueName: events.venueName,
      })
      .from(events)
      .where(eventFilter)
      .orderBy(asc(events.sortOrder), asc(events.startsAt)),
    db
      .select({
        id: scheduleItems.id,
        eventId: scheduleItems.eventId,
        startsAt: scheduleItems.startsAt,
        title: scheduleItems.title,
        location: scheduleItems.location,
        description: scheduleItems.description,
      })
      .from(scheduleItems)
      .innerJoin(events, eq(events.id, scheduleItems.eventId))
      .where(and(eq(scheduleItems.visibleToGuests, true), eventFilter))
      .orderBy(asc(scheduleItems.startsAt), asc(scheduleItems.sortOrder)),
  ]);

  return eventRows.map((event) => ({
    ...event,
    items: itemRows
      .filter((i) => i.eventId === event.id)
      .map((i) => ({
        id: i.id,
        startsAt: i.startsAt,
        title: i.title,
        location: i.location,
        description: i.description,
      })),
  }));
}

export type GuestPlanEvent = Awaited<ReturnType<typeof getGuestPlan>>[number];
