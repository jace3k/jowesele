import "server-only";
import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  crewMembers,
  events,
  scheduleItemCrew,
  scheduleItems,
} from "@/db/schema";

/**
 * A helper's personal plan for /ekipa/[token]. The token must already have
 * passed `isWellFormedCrewToken` and the rate limiter.
 *
 * Private notes are selected only for the helper's own steps (a separate
 * query), so other steps' notes never leave the database. No guest data.
 */
export async function getCrewView(token: string) {
  const member = await db.query.crewMembers.findFirst({
    where: eq(crewMembers.token, token),
    columns: { id: true, name: true, role: true },
  });
  if (!member) return null;

  const own = await db
    .select({
      id: scheduleItems.id,
      eventId: scheduleItems.eventId,
      privateNote: scheduleItems.privateNote,
    })
    .from(scheduleItemCrew)
    .innerJoin(
      scheduleItems,
      eq(scheduleItems.id, scheduleItemCrew.scheduleItemId),
    )
    .where(eq(scheduleItemCrew.crewMemberId, member.id));

  const ownIds = own.map((o) => o.id);
  const eventIds = [...new Set(own.map((o) => o.eventId))];

  const [eventRows, itemRows, partners, settingsRow, contactCrew] =
    await Promise.all([
      eventIds.length
        ? db
            .select({
              id: events.id,
              name: events.name,
              startsAt: events.startsAt,
              venueName: events.venueName,
            })
            .from(events)
            .where(inArray(events.id, eventIds))
            .orderBy(asc(events.sortOrder), asc(events.startsAt))
        : [],
      eventIds.length
        ? db
            .select({
              id: scheduleItems.id,
              eventId: scheduleItems.eventId,
              startsAt: scheduleItems.startsAt,
              title: scheduleItems.title,
              location: scheduleItems.location,
              description: scheduleItems.description,
            })
            .from(scheduleItems)
            .where(inArray(scheduleItems.eventId, eventIds))
            .orderBy(asc(scheduleItems.startsAt), asc(scheduleItems.sortOrder))
        : [],
      ownIds.length
        ? db
            .select({
              itemId: scheduleItemCrew.scheduleItemId,
              name: crewMembers.name,
              role: crewMembers.role,
            })
            .from(scheduleItemCrew)
            .innerJoin(
              crewMembers,
              eq(crewMembers.id, scheduleItemCrew.crewMemberId),
            )
            .where(
              and(
                inArray(scheduleItemCrew.scheduleItemId, ownIds),
                ne(scheduleItemCrew.crewMemberId, member.id),
              ),
            )
            .orderBy(asc(crewMembers.sortOrder))
        : [],
      db.query.settings.findFirst({ columns: { contactPhones: true } }),
      db
        .select({
          name: crewMembers.name,
          role: crewMembers.role,
          phone: crewMembers.phone,
        })
        .from(crewMembers)
        .where(
          and(
            eq(crewMembers.showAsContact, true),
            ne(crewMembers.id, member.id),
          ),
        )
        .orderBy(asc(crewMembers.sortOrder), asc(crewMembers.name)),
    ]);

  const noteById = new Map(own.map((o) => [o.id, o.privateNote]));
  const contacts = [
    ...(settingsRow?.contactPhones ?? []).map((c) => ({
      name: c.name,
      role: null as string | null,
      phone: c.phone,
    })),
    ...contactCrew.flatMap((c) => (c.phone ? [{ ...c, phone: c.phone }] : [])),
  ];

  return {
    member: { name: member.name, role: member.role },
    events: eventRows.map((event) => ({
      ...event,
      items: itemRows
        .filter((i) => i.eventId === event.id)
        .map((item) => {
          const mine = noteById.has(item.id);
          return {
            id: item.id,
            startsAt: item.startsAt,
            title: item.title,
            location: item.location,
            description: item.description,
            mine,
            privateNote: mine ? (noteById.get(item.id) ?? null) : null,
            with: mine
              ? partners
                  .filter((p) => p.itemId === item.id)
                  .map(({ name, role }) => ({ name, role }))
              : [],
          };
        }),
    })),
    contacts,
  };
}

export type CrewView = NonNullable<Awaited<ReturnType<typeof getCrewView>>>;
