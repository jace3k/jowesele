import { pgTable, smallint, text, uuid } from "drizzle-orm/pg-core";
import { id, timestamps } from "./_shared";
import { guests } from "./invitations";

export const tables = pgTable("tables", {
  id: id(),
  name: text("name").notNull(),
  number: smallint("number"),
  capacity: smallint("capacity"),
  notes: text("notes"),
  ...timestamps,
});

/** One seat per guest (guest_id is the PK). */
export const seatAssignments = pgTable("seat_assignments", {
  guestId: uuid("guest_id")
    .primaryKey()
    .references(() => guests.id, { onDelete: "cascade" }),
  tableId: uuid("table_id")
    .notNull()
    .references(() => tables.id, { onDelete: "cascade" }),
  ...timestamps,
});
