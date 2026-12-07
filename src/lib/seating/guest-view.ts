import "server-only";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { guests as guestsTable } from "@/db/schema";
import { displayNumbers, type Piece } from "@/lib/seating/geometry";

export type GuestSeatingTable = {
  id: string;
  name: string;
  number: number | null;
};

export type GuestSeat = {
  guestId: string;
  name: string;
  /** Null while the guest has no chair. */
  table: GuestSeatingTable | null;
  seatNumber: number | null;
  /** `${pieceId}:${seat}` */
  chairKey: string | null;
};

export type GuestSeating = {
  tables: GuestSeatingTable[];
  pieces: Piece[];
  /** The household's chairs (empty for the table QR session). */
  household: GuestSeat[];
  /** Other guests at the household's tables, by table id. */
  tableMates: Map<string, string[]>;
};

const fullName = (g: { firstName: string; lastName: string }) =>
  [g.firstName, g.lastName].filter(Boolean).join(" ");

/**
 * The floor plan for /stol, plus where the given household sits. Never exposes
 * who sits elsewhere: names are returned only for the household's own tables.
 */
export async function getGuestSeating(
  household: { id: string; firstName: string; lastName: string }[],
): Promise<GuestSeating> {
  const [tables, rawPieces, seats] = await Promise.all([
    db.query.tables.findMany({
      columns: { id: true, name: true, number: true },
    }),
    db.query.tablePieces.findMany({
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
    db.query.seatAssignments.findMany({
      columns: { guestId: true, pieceId: true, seat: true },
    }),
  ]);

  const pieces: Piece[] = rawPieces.map((p) => ({
    ...p,
    rotation: p.rotation === 90 ? 90 : 0,
  }));
  const pieceById = new Map(pieces.map((p) => [p.id, p]));
  const tableById = new Map(tables.map((t) => [t.id, t]));
  const seatByGuest = new Map(seats.map((s) => [s.guestId, s]));

  const numbersByTable = new Map<string, Map<string, number>>();
  const numberOf = (tableId: string, key: string) => {
    let numbers = numbersByTable.get(tableId);
    if (!numbers) {
      numbers = displayNumbers(
        pieces.filter((p) => p.tableId === tableId),
        pieces,
      );
      numbersByTable.set(tableId, numbers);
    }
    return numbers.get(key) ?? null;
  };

  const seated: GuestSeat[] = household.map((g) => {
    const s = seatByGuest.get(g.id);
    const piece = s && pieceById.get(s.pieceId);
    const table = piece && tableById.get(piece.tableId);
    if (!s || !piece || !table) {
      return {
        guestId: g.id,
        name: fullName(g),
        table: null,
        seatNumber: null,
        chairKey: null,
      };
    }
    const chairKey = `${s.pieceId}:${s.seat}`;
    return {
      guestId: g.id,
      name: fullName(g),
      table,
      seatNumber: numberOf(table.id, chairKey),
      chairKey,
    };
  });

  // Names of the others at the household's tables.
  const ownIds = new Set(household.map((g) => g.id));
  const ownTables = new Set(
    seated.flatMap((s) => (s.table ? [s.table.id] : [])),
  );
  const mateSeats = seats.filter((s) => {
    const piece = pieceById.get(s.pieceId);
    return piece && ownTables.has(piece.tableId) && !ownIds.has(s.guestId);
  });
  const tableMates = new Map<string, string[]>();
  if (mateSeats.length > 0) {
    const mates = await db.query.guests.findMany({
      columns: { id: true, firstName: true, lastName: true },
      where: inArray(
        guestsTable.id,
        mateSeats.map((s) => s.guestId),
      ),
    });
    const mateById = new Map(mates.map((m) => [m.id, m]));
    const ordered = mateSeats
      .map((s) => {
        const tableId = pieceById.get(s.pieceId)!.tableId;
        return {
          tableId,
          n: numberOf(tableId, `${s.pieceId}:${s.seat}`) ?? 0,
          guest: mateById.get(s.guestId),
        };
      })
      .sort((a, b) => a.n - b.n);
    for (const m of ordered) {
      if (!m.guest) continue;
      const list = tableMates.get(m.tableId) ?? [];
      list.push(fullName(m.guest));
      tableMates.set(m.tableId, list);
    }
  }

  return { tables, pieces, household: seated, tableMates };
}
