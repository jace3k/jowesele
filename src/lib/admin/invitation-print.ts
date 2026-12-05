import "server-only";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { invitations } from "@/db/schema";

/** Everything a printed invitation shows, for the given ids (kept in that order). */
export async function loadPrintInvitations(ids: string[]) {
  if (ids.length === 0) return [];
  const rows = await db.query.invitations.findMany({
    where: inArray(invitations.id, ids),
    columns: { id: true, token: true, displayName: true, salutation: true },
    with: {
      guests: {
        orderBy: (g, { asc }) => [asc(g.sortOrder), asc(g.createdAt)],
        columns: { firstName: true, lastName: true, isPlusOne: true },
      },
      events: {
        with: {
          event: {
            columns: {
              id: true,
              name: true,
              startsAt: true,
              venueName: true,
              address: true,
            },
          },
        },
      },
      accommodation: { columns: { name: true, address: true } },
    },
  });

  const byId = new Map(
    rows.map((inv) => [
      inv.id,
      {
        id: inv.id,
        token: inv.token,
        displayName: inv.displayName,
        salutation: inv.salutation,
        // The companion is added by the guest later; the card names the household.
        guestNames: inv.guests
          .filter((g) => !g.isPlusOne)
          .map((g) => [g.firstName, g.lastName].filter(Boolean).join(" ")),
        /** Chosen by the couple in the admin form; null = none. */
        hotel: inv.accommodation ?? null,
        events: inv.events
          .map((ie) => ie.event)
          .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()),
      },
    ]),
  );
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export type PrintInvitation = Awaited<
  ReturnType<typeof loadPrintInvitations>
>[number];
