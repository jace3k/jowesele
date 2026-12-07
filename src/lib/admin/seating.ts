import "server-only";
import { db as defaultDb, type Db } from "@/db";
import { guestStatus, type GuestStatus } from "@/lib/admin/invitations";
import type { Piece } from "@/lib/seating/geometry";

export type DbOrTx = Db | Parameters<Parameters<Db["transaction"]>[0]>[0];

export type SeatingTable = {
  id: string;
  name: string;
  number: number | null;
  notes: string | null;
};

export type SeatingGuest = {
  id: string;
  invitationId: string;
  invitationName: string;
  firstName: string;
  lastName: string;
  status: GuestStatus;
};

export type SeatingPlan = {
  tables: SeatingTable[];
  pieces: Piece[];
  seats: { guestId: string; pieceId: string; seat: string }[];
  guests: SeatingGuest[];
};

const collator = new Intl.Collator("pl", { sensitivity: "base" });

/**
 * Tables ordered by number (nulls last) then name: the order `reconcile()`
 * uses to break ties.
 */
export function sortTables<T extends { name: string; number: number | null }>(
  tables: T[],
): T[] {
  return [...tables].sort(
    (a, b) =>
      (a.number ?? Infinity) - (b.number ?? Infinity) ||
      collator.compare(a.name, b.name),
  );
}

/**
 * The whole seating plan (small: ≤ ~300 guests). Guests who declined every
 * event are left out unless they still hold a chair.
 */
export async function loadSeatingPlan(
  conn: DbOrTx = defaultDb,
): Promise<SeatingPlan> {
  const [tables, pieces, seats, invitations] = await Promise.all([
    conn.query.tables.findMany({
      columns: { id: true, name: true, number: true, notes: true },
    }),
    conn.query.tablePieces.findMany({
      columns: {
        id: true,
        tableId: true,
        shape: true,
        x: true,
        y: true,
        rotation: true,
        seats: true,
        endSeats: true,
      },
      orderBy: (p, { asc }) => [asc(p.createdAt)],
    }),
    conn.query.seatAssignments.findMany({
      columns: { guestId: true, pieceId: true, seat: true },
    }),
    conn.query.invitations.findMany({
      columns: { id: true, displayName: true },
      with: {
        guests: {
          orderBy: (g, { asc }) => [asc(g.sortOrder), asc(g.createdAt)],
          columns: { id: true, firstName: true, lastName: true },
          with: { rsvps: { columns: { status: true } } },
        },
      },
    }),
  ]);

  const seated = new Set(seats.map((s) => s.guestId));
  const guests = invitations
    .sort((a, b) => collator.compare(a.displayName, b.displayName))
    .flatMap((inv) =>
      inv.guests.map((g) => ({
        id: g.id,
        invitationId: inv.id,
        invitationName: inv.displayName,
        firstName: g.firstName,
        lastName: g.lastName,
        status: guestStatus(g.rsvps),
      })),
    )
    .filter((g) => g.status !== "declined" || seated.has(g.id));

  return {
    tables: sortTables(tables),
    pieces: pieces.map((p) => ({
      ...p,
      rotation: p.rotation === 90 ? 90 : 0,
    })),
    seats,
    guests,
  };
}
