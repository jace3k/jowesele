import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  pgTable,
  real,
  smallint,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_shared";
import { tableShape } from "./enums";
import { guests } from "./invitations";

/**
 * A logical table guests are seated at: one or more joined pieces. Capacity
 * is derived from the pieces' visible chairs (src/lib/seating/geometry.ts).
 */
export const tables = pgTable("tables", {
  id: id(),
  name: text("name").notNull(),
  number: smallint("number"),
  notes: text("notes"),
  ...timestamps,
});

/** One physical table on the floor plan; touching rect pieces share a table. */
export const tablePieces = pgTable(
  "table_pieces",
  {
    id: id(),
    tableId: uuid("table_id")
      .notNull()
      .references(() => tables.id, { onDelete: "cascade" }),
    shape: tableShape("shape").notNull(),
    /** Centre, in plan units (1 unit = 1 chair pitch). */
    x: real("x").notNull(),
    y: real("y").notNull(),
    rotation: smallint("rotation").notNull().default(0),
    /** round: chairs around it; rect: chairs per long side. */
    seats: smallint("seats").notNull(),
    endSeats: boolean("end_seats").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index("table_pieces_table_id_idx").on(t.tableId),
    check("table_pieces_rotation_chk", sql`${t.rotation} in (0, 90)`),
  ],
);

/** One chair per guest (guest_id is the PK), one guest per chair. */
export const seatAssignments = pgTable(
  "seat_assignments",
  {
    guestId: uuid("guest_id")
      .primaryKey()
      .references(() => guests.id, { onDelete: "cascade" }),
    pieceId: uuid("piece_id")
      .notNull()
      .references(() => tablePieces.id, { onDelete: "cascade" }),
    /** Stable seat key within the piece (see geometry.ts). */
    seat: text("seat").notNull(),
    ...timestamps,
  },
  (t) => [unique("seat_assignments_piece_seat_uq").on(t.pieceId, t.seat)],
);
