import "server-only";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { crewMembers, scheduleItemCrew } from "@/db/schema";

/** Everything the admin day planner shows: events with steps, and helpers. */
export async function getAdminPlan() {
  const [eventRows, crewRows, counts] = await Promise.all([
    db.query.events.findMany({
      columns: { id: true, slug: true, name: true, startsAt: true },
      orderBy: (e, { asc }) => [asc(e.sortOrder), asc(e.startsAt)],
      with: {
        schedule: {
          orderBy: (s, { asc }) => [asc(s.startsAt), asc(s.sortOrder)],
          columns: {
            id: true,
            startsAt: true,
            title: true,
            location: true,
            description: true,
            privateNote: true,
            visibleToGuests: true,
          },
          with: {
            crew: {
              with: {
                member: {
                  columns: {
                    id: true,
                    name: true,
                    role: true,
                    sortOrder: true,
                  },
                },
              },
            },
          },
        },
      },
    }),
    db.query.crewMembers.findMany({
      orderBy: (c, { asc }) => [asc(c.sortOrder), asc(c.name)],
      columns: {
        id: true,
        name: true,
        role: true,
        phone: true,
        email: true,
        adminNote: true,
        showAsContact: true,
        token: true,
      },
    }),
    db
      .select({ id: scheduleItemCrew.crewMemberId, n: count() })
      .from(scheduleItemCrew)
      .innerJoin(crewMembers, eq(crewMembers.id, scheduleItemCrew.crewMemberId))
      .groupBy(scheduleItemCrew.crewMemberId),
  ]);

  const itemCount = new Map(counts.map((c) => [c.id, c.n]));
  return {
    events: eventRows.map(({ schedule, ...event }) => ({
      ...event,
      items: schedule.map(({ crew, ...item }) => ({
        ...item,
        crew: crew
          .map((c) => c.member)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map(({ id, name, role }) => ({ id, name, role })),
      })),
    })),
    crew: crewRows.map((c) => ({ ...c, itemCount: itemCount.get(c.id) ?? 0 })),
  };
}

export type AdminPlan = Awaited<ReturnType<typeof getAdminPlan>>;
export type AdminPlanEvent = AdminPlan["events"][number];
export type AdminPlanItem = AdminPlanEvent["items"][number];
export type AdminCrewRow = AdminPlan["crew"][number];
