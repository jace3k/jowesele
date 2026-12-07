"use server";

import { and, eq, inArray } from "drizzle-orm";
import type { z } from "zod";
import { db } from "@/db";
import { guests, seatAssignments, tablePieces, tables } from "@/db/schema";
import {
  loadSeatingPlan,
  sortTables,
  type DbOrTx,
  type SeatingPlan,
} from "@/lib/admin/seating";
import { requireAdmin } from "@/lib/auth/session";
import {
  chairsOf,
  footprint,
  GRID,
  overlaps,
  reconcile,
  SEAT_LIMITS,
  snapPosition,
  touching,
  type Piece,
} from "@/lib/seating/geometry";

import {
  addPieceSchema,
  assignSeatSchema,
  movePieceSchema,
  pieceIdSchema,
  unassignSeatSchema,
  updatePieceSchema,
  updateTableSchema,
} from "@/lib/validation/seating";

export type SeatingResult =
  | {
      ok: true;
      plan: SeatingPlan;
      /** Full names of guests who lost their chair in this change. */
      unseated: string[];
    }
  | { ok: false; error: "invalid" | "overlap" | "notFound" };

type Failure = Extract<SeatingResult, { ok: false }>["error"];
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Footprints (chairs included, plus a little clearance) intersect. */
function tooClose(a: Piece, b: Piece): boolean {
  const pad = 1;
  const fa = footprint(a);
  const fb = footprint(b);
  return (
    fa.left - pad < fb.right &&
    fb.left < fa.right + pad &&
    fa.top - pad < fb.bottom &&
    fb.top < fa.bottom + pad
  );
}

const DEFAULTS = {
  round: { seats: 8, endSeats: false },
  rect: { seats: 3, endSeats: false },
} as const;

/** Auth + zod + one transaction that ends by returning the fresh plan. */
async function mutate<S extends z.ZodType>(
  schema: S,
  input: unknown,
  fn: (tx: Tx, data: z.output<S>) => Promise<string[] | Failure>,
): Promise<SeatingResult> {
  await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  let failure: Failure | null = null;
  try {
    return await db.transaction(async (tx): Promise<SeatingResult> => {
      const out = await fn(tx, parsed.data);
      if (typeof out === "string") {
        failure = out;
        tx.rollback(); // throws, undoing any partial writes
      }
      return {
        ok: true,
        plan: await loadSeatingPlan(tx),
        unseated: out as string[],
      };
    });
  } catch (e) {
    if (failure) return { ok: false, error: failure };
    throw e;
  }
}

async function loadPieces(tx: DbOrTx): Promise<Piece[]> {
  const rows = await tx.query.tablePieces.findMany({
    orderBy: (p, { asc }) => [asc(p.createdAt)],
  });
  return rows.map((p) => ({
    id: p.id,
    tableId: p.tableId,
    shape: p.shape,
    x: p.x,
    y: p.y,
    rotation: p.rotation === 90 ? 90 : 0,
    seats: p.seats,
    endSeats: p.endSeats,
  }));
}

async function guestNames(tx: Tx, ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const rows = await tx
    .select({ firstName: guests.firstName, lastName: guests.lastName })
    .from(guests)
    .where(inArray(guests.id, ids));
  return rows.map((g) => [g.firstName, g.lastName].filter(Boolean).join(" "));
}

/** Lowest `${base} (k)`, k ≥ 2, not in `taken`. */
function suffixName(base: string, taken: Set<string>): string {
  for (let k = 2; ; k++) {
    const name = `${base} (${k})`;
    if (!taken.has(name)) return name;
  }
}

/**
 * Regroups every piece after a layout change (the DB rows already hold the
 * new positions): touching pieces share one table, split groups get new
 * tables, empty tables go, and guests on chairs that no longer exist or are
 * now covered are unseated. Returns those guests' names.
 */
async function applyLayout(
  tx: Tx,
  next: Piece[],
  movedPieceId?: string,
): Promise<string[]> {
  const tableRows = sortTables(
    await tx.query.tables.findMany({
      columns: { id: true, name: true, number: true },
    }),
  );
  const byId = new Map(tableRows.map((t) => [t.id, t]));
  const taken = new Set(tableRows.map((t) => t.name));
  const rec = reconcile(
    next,
    tableRows.map((t) => t.id),
    movedPieceId,
  );

  const created = new Map<string, string>();
  for (const nt of rec.newTables) {
    const name = suffixName(byId.get(nt.fromTableId)?.name ?? "Stół", taken);
    taken.add(name);
    const [row] = await tx
      .insert(tables)
      .values({ name })
      .returning({ id: tables.id });
    created.set(nt.key, row!.id);
  }

  const final = next.map((p) => {
    const key = rec.tableOf.get(p.id) ?? p.tableId;
    return { ...p, tableId: created.get(key) ?? key };
  });
  for (const p of final) {
    const before = next.find((n) => n.id === p.id)!;
    if (before.tableId !== p.tableId) {
      await tx
        .update(tablePieces)
        .set({ tableId: p.tableId })
        .where(eq(tablePieces.id, p.id));
    }
  }
  if (rec.emptyTableIds.length > 0) {
    await tx.delete(tables).where(inArray(tables.id, rec.emptyTableIds));
  }

  const visible = new Set(
    final
      .flatMap((p) => chairsOf(p, final))
      .filter((c) => !c.hidden)
      .map((c) => `${c.pieceId}:${c.seat}`),
  );
  const seats = await tx.query.seatAssignments.findMany({
    columns: { guestId: true, pieceId: true, seat: true },
  });
  const lost = seats
    .filter((s) => !visible.has(`${s.pieceId}:${s.seat}`))
    .map((s) => s.guestId);
  if (lost.length > 0) {
    await tx
      .delete(seatAssignments)
      .where(inArray(seatAssignments.guestId, lost));
  }
  return guestNames(tx, lost);
}

export async function addPiece(input: unknown): Promise<SeatingResult> {
  return mutate(addPieceSchema, input, async (tx, data) => {
    const pieces = await loadPieces(tx);
    const tableRows = await tx.query.tables.findMany({
      columns: { number: true },
    });
    const number = Math.max(0, ...tableRows.map((t) => t.number ?? 0)) + 1;
    const piece: Piece = {
      id: "new",
      tableId: "new",
      shape: data.shape,
      x: Math.round(data.x * 2) / 2,
      y: Math.round(data.y * 2) / 2,
      rotation: 0,
      ...DEFAULTS[data.shape],
    };
    // Keep chairs clear of other tables, so a new table never joins or
    // crowds an existing one.
    const crowded = () => pieces.some((o) => tooClose(piece, o));
    for (let i = 0; i < 60 && crowded(); i++) piece.x += GRID;
    if (crowded()) return "overlap";

    const [table] = await tx
      .insert(tables)
      .values({ name: `Stół ${number}`, number })
      .returning({ id: tables.id });
    const [row] = await tx
      .insert(tablePieces)
      .values({
        tableId: table!.id,
        shape: piece.shape,
        x: piece.x,
        y: piece.y,
        rotation: 0,
        seats: piece.seats,
        endSeats: piece.endSeats,
      })
      .returning({ id: tablePieces.id });
    return applyLayout(tx, [
      ...pieces,
      { ...piece, id: row!.id, tableId: table!.id },
    ]);
  });
}

export async function movePiece(input: unknown): Promise<SeatingResult> {
  return mutate(movePieceSchema, input, async (tx, data) => {
    const pieces = await loadPieces(tx);
    const piece = pieces.find((p) => p.id === data.pieceId);
    if (!piece) return "notFound";
    const others = pieces.filter((p) => p.id !== piece.id);
    const moved: Piece = {
      ...piece,
      x: data.x,
      y: data.y,
      rotation: piece.shape === "rect" ? data.rotation : 0,
    };
    const snap = snapPosition(moved, others);
    const final = { ...moved, x: snap.x, y: snap.y };
    if (others.some((o) => overlaps(final, o))) return "overlap";

    await tx
      .update(tablePieces)
      .set({ x: final.x, y: final.y, rotation: final.rotation })
      .where(eq(tablePieces.id, piece.id));
    return applyLayout(tx, [...others, final], piece.id);
  });
}

export async function updatePiece(input: unknown): Promise<SeatingResult> {
  return mutate(updatePieceSchema, input, async (tx, data) => {
    const pieces = await loadPieces(tx);
    const piece = pieces.find((p) => p.id === data.pieceId);
    if (!piece) return "notFound";
    const limits = SEAT_LIMITS[piece.shape];
    if (data.seats < limits.min || data.seats > limits.max) return "invalid";

    const others = pieces.filter((p) => p.id !== piece.id);
    const resized: Piece = {
      ...piece,
      seats: data.seats,
      endSeats: piece.shape === "rect" && data.endSeats,
    };
    // A rect resizes from its centre or keeps one end in place: of the
    // shapes that fit, take the one that stays joined to the most of its
    // current neighbours (so a joined table neither splits when shortened
    // nor gets stuck when lengthened), preferring the centred one.
    const half = (data.seats - piece.seats) / 2;
    const shifts = piece.shape === "rect" ? [0, half, -half] : [0];
    const neighbours = others.filter((o) => touching(piece, o));
    const final = shifts
      .map((s): Piece =>
        piece.rotation === 0
          ? { ...resized, x: piece.x + s }
          : { ...resized, y: piece.y + s },
      )
      .filter((c) => !others.some((o) => overlaps(c, o)))
      .map((c) => ({
        c,
        kept: neighbours.filter((o) => touching(c, o)).length,
      }))
      .reduce<{ c: Piece; kept: number } | null>(
        (best, x) => (!best || x.kept > best.kept ? x : best),
        null,
      )?.c;
    if (!final) return "overlap";

    await tx
      .update(tablePieces)
      .set({
        x: final.x,
        y: final.y,
        seats: final.seats,
        endSeats: final.endSeats,
      })
      .where(eq(tablePieces.id, piece.id));
    return applyLayout(tx, [...others, final]);
  });
}

export async function deletePiece(input: unknown): Promise<SeatingResult> {
  return mutate(pieceIdSchema, input, async (tx, data) => {
    const pieces = await loadPieces(tx);
    if (!pieces.some((p) => p.id === data.pieceId)) return "notFound";
    const onPiece = await tx
      .select({ guestId: seatAssignments.guestId })
      .from(seatAssignments)
      .where(eq(seatAssignments.pieceId, data.pieceId));
    const names = await guestNames(
      tx,
      onPiece.map((s) => s.guestId),
    );
    // Cascades its seat assignments.
    await tx.delete(tablePieces).where(eq(tablePieces.id, data.pieceId));
    const lost = await applyLayout(
      tx,
      pieces.filter((p) => p.id !== data.pieceId),
    );
    return [...names, ...lost];
  });
}

export async function updateTable(input: unknown): Promise<SeatingResult> {
  return mutate(updateTableSchema, input, async (tx, data) => {
    const [row] = await tx
      .update(tables)
      .set({ name: data.name, number: data.number, notes: data.notes })
      .where(eq(tables.id, data.tableId))
      .returning({ id: tables.id });
    return row ? [] : "notFound";
  });
}

export async function assignSeat(input: unknown): Promise<SeatingResult> {
  return mutate(assignSeatSchema, input, async (tx, data) => {
    const pieces = await loadPieces(tx);
    const piece = pieces.find((p) => p.id === data.pieceId);
    if (!piece) return "notFound";
    const chair = chairsOf(piece, pieces).find((c) => c.seat === data.seat);
    if (!chair || chair.hidden) return "invalid";
    const guest = await tx.query.guests.findFirst({
      columns: { id: true },
      where: eq(guests.id, data.guestId),
    });
    if (!guest) return "notFound";

    const prev = await tx.query.seatAssignments.findFirst({
      where: eq(seatAssignments.guestId, data.guestId),
    });
    const occ = await tx.query.seatAssignments.findFirst({
      where: and(
        eq(seatAssignments.pieceId, data.pieceId),
        eq(seatAssignments.seat, data.seat),
      ),
    });
    if (occ?.guestId === data.guestId) return [];

    // Delete both rows first so the (piece, seat) unique never fires mid-swap.
    await tx
      .delete(seatAssignments)
      .where(
        inArray(
          seatAssignments.guestId,
          occ ? [data.guestId, occ.guestId] : [data.guestId],
        ),
      );
    await tx.insert(seatAssignments).values({
      guestId: data.guestId,
      pieceId: data.pieceId,
      seat: data.seat,
    });
    if (!occ) return [];
    if (prev) {
      await tx.insert(seatAssignments).values({
        guestId: occ.guestId,
        pieceId: prev.pieceId,
        seat: prev.seat,
      });
      return [];
    }
    return guestNames(tx, [occ.guestId]);
  });
}

export async function unassignSeat(input: unknown): Promise<SeatingResult> {
  return mutate(unassignSeatSchema, input, async (tx, data) => {
    await tx
      .delete(seatAssignments)
      .where(eq(seatAssignments.guestId, data.guestId));
    return [];
  });
}
