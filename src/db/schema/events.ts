import {
  boolean,
  doublePrecision,
  index,
  pgTable,
  primaryKey,
  smallint,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps, tstz } from "./_shared";
import { rsvpStatus } from "./enums";
import { guests, invitations } from "./invitations";

/** Ceremony, reception, poprawiny, optional pre-events. */
export const events = pgTable("events", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  startsAt: tstz("starts_at").notNull(),
  endsAt: tstz("ends_at"),
  venueName: text("venue_name").notNull(),
  address: text("address").notNull(),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  mapUrl: text("map_url"),
  /** Markdown */
  description: text("description"),
  sortOrder: smallint("sort_order").notNull().default(0),
  ...timestamps,
});

/** Which invitations are invited to which events (not everyone gets poprawiny). */
export const invitationEvents = pgTable(
  "invitation_events",
  {
    invitationId: uuid("invitation_id")
      .notNull()
      .references(() => invitations.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.invitationId, t.eventId] }),
    index("invitation_events_event_idx").on(t.eventId),
  ],
);

export const rsvpResponses = pgTable(
  "rsvp_responses",
  {
    id: id(),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    status: rsvpStatus("status").notNull().default("pending"),
    ...timestamps,
  },
  (t) => [
    unique("rsvp_guest_event_uq").on(t.guestId, t.eventId),
    index("rsvp_event_status_idx").on(t.eventId, t.status),
  ],
);

export const scheduleItems = pgTable(
  "schedule_items",
  {
    id: id(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    /** Absolute start; may fall on the next day (oczepiny at 00:00). */
    startsAt: tstz("starts_at").notNull(),
    title: text("title").notNull(),
    /** Public: shown to guests (when visible) and to helpers. */
    description: text("description"),
    /** Short place, e.g. "Sala B", "przed kościołem". */
    location: text("location"),
    /** Admin and the step's assigned helpers only. Never sent to guests. */
    privateNote: text("private_note"),
    visibleToGuests: boolean("visible_to_guests").notNull().default(true),
    /** Tiebreaker for steps with the same start. */
    sortOrder: smallint("sort_order").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("schedule_items_event_starts_idx").on(t.eventId, t.startsAt)],
);
