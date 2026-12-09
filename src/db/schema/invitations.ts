import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  index,
  integer,
  pgTable,
  smallint,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps, tstz } from "./_shared";
import { accommodations } from "./content";
import { diet, groupColor, transportMode } from "./enums";

/**
 * The couple's own grouping of households (e.g. "Rodzina Panny Młodej",
 * "Znajomi ze studiów"), for the admin list only; guests never see it.
 */
export const invitationGroups = pgTable("invitation_groups", {
  id: id(),
  name: text("name").notNull(),
  color: groupColor("color").notNull().default("sage"),
  sortOrder: smallint("sort_order").notNull().default(0),
  ...timestamps,
});

/**
 * Nameless, colour-only cluster of invitations inside a group (e.g. an uncle
 * and his grown-up children), for the admin group view. One left without
 * invitations is deleted (`pruneSubgroups`).
 */
export const invitationSubgroups = pgTable("invitation_subgroups", {
  id: id(),
  groupId: uuid("group_id")
    .notNull()
    .references(() => invitationGroups.id, { onDelete: "cascade" }),
  color: groupColor("color").notNull().default("sage"),
  sortOrder: smallint("sort_order").notNull().default(0),
  ...timestamps,
});

/** One per household / printed invitation. `token` is the bearer secret in the QR code. */
export const invitations = pgTable("invitations", {
  id: id(),
  token: text("token").notNull().unique(),
  /** Bumped when the token is regenerated: invalidates existing guest cookies. */
  sessionVersion: integer("session_version").notNull().default(1),
  displayName: text("display_name").notNull(),
  salutation: text("salutation").notNull(),
  maxGuests: smallint("max_guests").notNull().default(2),
  allowPlusOne: boolean("allow_plus_one").notNull().default(false),
  /**
   * Hotel printed on this invitation (and shown on its page), chosen by the
   * couple; null = none. Independent of the guests' accommodation answer.
   */
  accommodationId: uuid("accommodation_id").references(
    (): AnyPgColumn => accommodations.id,
    { onDelete: "set null" },
  ),
  /**
   * Couple's preset for the household's hotel answer: what the RSVP form
   * shows until the guests save their own (invitation_logistics). Nights use
   * the same format as invitation_logistics.accommodation_nights.
   */
  defaultNeedsAccommodation: boolean("default_needs_accommodation")
    .notNull()
    .default(false),
  defaultAccommodationNights: text("default_accommodation_nights"),
  /**
   * Which preferences the household is asked about. A disabled one is hidden
   * from the guests and ignored when they save.
   */
  showDiet: boolean("show_diet").notNull().default(true),
  showAccommodation: boolean("show_accommodation").notNull().default(true),
  showNotes: boolean("show_notes").notNull().default(true),
  notesAdmin: text("notes_admin"),
  /** Admin-only grouping; null = ungrouped. */
  groupId: uuid("group_id").references(() => invitationGroups.id, {
    onDelete: "set null",
  }),
  /**
   * Cluster inside the group; always one of `group_id`'s own. Cleared, with
   * `board_order`, whenever the group changes.
   */
  subgroupId: uuid("subgroup_id").references(() => invitationSubgroups.id, {
    onDelete: "set null",
  }),
  /**
   * Place within the subgroup (or among the group's loose invitations) in the
   * group view; null = after the placed ones, by name.
   */
  boardOrder: smallint("board_order"),
  rsvpSubmittedAt: tstz("rsvp_submitted_at"),
  lastOpenedAt: tstz("last_opened_at"),
  openCount: integer("open_count").notNull().default(0),
  ...timestamps,
});

export const guests = pgTable(
  "guests",
  {
    id: id(),
    invitationId: uuid("invitation_id")
      .notNull()
      .references(() => invitations.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull().default(""),
    isChild: boolean("is_child").notNull().default(false),
    childAge: smallint("child_age"),
    /** Created by the guest in the RSVP form (when invitation.allow_plus_one). */
    isPlusOne: boolean("is_plus_one").notNull().default(false),
    email: text("email"),
    phoneE164: text("phone_e164"),
    emailOptIn: boolean("email_opt_in").notNull().default(false),
    smsOptIn: boolean("sms_opt_in").notNull().default(false),
    /** RODO: when consent was given (null when not opted in). */
    smsOptInAt: tstz("sms_opt_in_at"),
    sortOrder: smallint("sort_order").notNull().default(0),
    ...timestamps,
  },
  (t) => [
    index("guests_invitation_id_idx").on(t.invitationId),
    index("guests_sms_opt_in_idx")
      .on(t.smsOptIn)
      .where(sql`${t.smsOptIn}`),
  ],
);

export const guestPreferences = pgTable("guest_preferences", {
  guestId: uuid("guest_id")
    .primaryKey()
    .references(() => guests.id, { onDelete: "cascade" }),
  diet: diet("diet").notNull().default("standard"),
  allergies: text("allergies"),
  needsHighChair: boolean("needs_high_chair").notNull().default(false),
  notes: text("notes"),
  ...timestamps,
});

export const invitationLogistics = pgTable("invitation_logistics", {
  invitationId: uuid("invitation_id")
    .primaryKey()
    .references(() => invitations.id, { onDelete: "cascade" }),
  needsAccommodation: boolean("needs_accommodation").notNull().default(false),
  accommodationNights: text("accommodation_nights"),
  transport: transportMode("transport"),
  rideSeatsOffered: smallint("ride_seats_offered"),
  notes: text("notes"),
  /**
   * When the household last changed `notes` (set by saveRsvp only when the
   * text changes; `updated_at` moves on every autosave).
   */
  notesUpdatedAt: tstz("notes_updated_at"),
  /** When an admin marked the note handled; cleared when the note changes. */
  notesHandledAt: tstz("notes_handled_at"),
  ...timestamps,
});
