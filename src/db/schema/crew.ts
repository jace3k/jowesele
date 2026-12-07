import {
  boolean,
  index,
  pgTable,
  primaryKey,
  smallint,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_shared";
import { scheduleItems } from "./events";

/**
 * Wedding-day helpers (DJ, photographer, MC…). Each opens their personal
 * plan at /ekipa/[token]; regenerating `token` revokes the old link.
 */
export const crewMembers = pgTable("crew_members", {
  id: id(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  phone: text("phone"),
  /** Admin-only. */
  email: text("email"),
  /** Admin-only, never shown on helper pages. */
  adminNote: text("admin_note"),
  /** Listed (with phone) in every helper's contact block, e.g. the MC. */
  showAsContact: boolean("show_as_contact").notNull().default(false),
  /** 128-bit bearer secret from `generateToken()` (22 chars base64url). */
  token: text("token").notNull().unique(),
  sortOrder: smallint("sort_order").notNull().default(0),
  ...timestamps,
});

/** Which helpers are responsible for which schedule steps. */
export const scheduleItemCrew = pgTable(
  "schedule_item_crew",
  {
    scheduleItemId: uuid("schedule_item_id")
      .notNull()
      .references(() => scheduleItems.id, { onDelete: "cascade" }),
    crewMemberId: uuid("crew_member_id")
      .notNull()
      .references(() => crewMembers.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.scheduleItemId, t.crewMemberId] }),
    index("schedule_item_crew_member_idx").on(t.crewMemberId),
  ],
);
