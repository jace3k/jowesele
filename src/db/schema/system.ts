import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps, tstz } from "./_shared";
import { adminUsers } from "./auth";
import { notificationChannel, notificationStatus } from "./enums";
import { guests } from "./invitations";

export const notificationLog = pgTable(
  "notification_log",
  {
    id: id(),
    channel: notificationChannel("channel").notNull(),
    guestId: uuid("guest_id").references(() => guests.id, {
      onDelete: "set null",
    }),
    /** Recipient as sent (email / E.164), kept for audit until data purge. */
    recipient: text("recipient").notNull(),
    template: text("template").notNull(),
    status: notificationStatus("status").notNull().default("queued"),
    providerMessageId: text("provider_message_id"),
    error: text("error"),
    sentAt: tstz("sent_at"),
    ...timestamps,
  },
  (t) => [index("notification_log_created_idx").on(t.createdAt)],
);

/** Single-row settings table (id is always 1). */
export const settings = pgTable(
  "settings",
  {
    id: integer("id").primaryKey().default(1),
    coupleNames: text("couple_names").notNull(),
    weddingDate: date("wedding_date", { mode: "string" }).notNull(),
    rsvpDeadline: tstz("rsvp_deadline"),
    /**
     * Days before rsvp_deadline on which households without an answer get a
     * reminder (opted-in guests only), e.g. {7,2}; empty = no reminders.
     */
    rsvpReminderDays: integer("rsvp_reminder_days")
      .array()
      .notNull()
      .default(sql`'{}'::integer[]`),
    /**
     * E-mails and SMS to guests. Off = the invitation hides the notifications
     * section and nothing is sent; consents already given are kept.
     */
    notificationsEnabled: boolean("notifications_enabled")
      .notNull()
      .default(true),
    /** Contact numbers printed on the invitation card, e.g. one per partner. */
    contactPhones: jsonb("contact_phones")
      .$type<{ name: string; phone: string }[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    /** Off = guests only see the couple's names and a "coming soon" note; admins always see everything. */
    siteReady: boolean("site_ready").notNull().default(false),
    photoUploadEnabled: boolean("photo_upload_enabled").notNull().default(true),
    guestbookEnabled: boolean("guestbook_enabled").notNull().default(true),
    /** On = new entries wait for approval; off = shown at once (flagged ones still wait). */
    guestbookModeration: boolean("guestbook_moderation")
      .notNull()
      .default(true),
    /** Approved entries visible to all guests (off = each household sees its own). */
    guestbookPublic: boolean("guestbook_public").notNull().default(true),
    /** The shared table QR may write in the guestbook. */
    guestbookTableWriting: boolean("guestbook_table_writing")
      .notNull()
      .default(true),
    galleryPublicToGuests: boolean("gallery_public_to_guests")
      .notNull()
      .default(true),
    seatingVisible: boolean("seating_visible").notNull().default(false),
    musicEnabled: boolean("music_enabled").notNull().default(true),
    /** On = guest requests wait for approval; off = listed at once (flagged ones still wait). */
    musicModeration: boolean("music_moderation").notNull().default(false),
    /** Approved requests visible (and votable) for all guests; off = each household sees its own. */
    musicPublic: boolean("music_public").notNull().default(true),
    /** Max requests per household (do-not-play wishes included). */
    musicRequestLimit: integer("music_request_limit").notNull().default(5),
    /** After this instant guests can no longer add requests (null = open). */
    musicRequestDeadline: tstz("music_request_deadline"),
    /** Secret for the read-only DJ list (/dj/[token]); null = link off, regenerate to revoke. */
    djShareToken: text("dj_share_token"),
    /** Secret for the shared table QR (/w/[token]); regenerate to revoke. */
    tableQrToken: text("table_qr_token").notNull(),
    ...timestamps,
  },
  (t) => [check("settings_singleton", sql`${t.id} = 1`)],
);

/**
 * The couple's own to-do list on the admin dashboard, shared by both admins.
 * `due_on` is a calendar day (not an instant); null assignee = both.
 */
export const adminTasks = pgTable(
  "admin_tasks",
  {
    id: id(),
    title: text("title").notNull(),
    dueOn: date("due_on", { mode: "string" }),
    assigneeId: uuid("assignee_id").references(() => adminUsers.id, {
      onDelete: "set null",
    }),
    doneAt: tstz("done_at"),
    createdBy: uuid("created_by").references(() => adminUsers.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (t) => [index("admin_tasks_done_due_idx").on(t.doneAt, t.dueOn)],
);
