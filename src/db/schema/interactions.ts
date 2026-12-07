import {
  bigint,
  boolean,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps, tstz } from "./_shared";
import { guestbookSource, guestbookStatus, photoStatus } from "./enums";
import { invitations } from "./invitations";

/**
 * Guest-contributed content. `invitation_id` is nullable (anonymous uploads via
 * the shared table QR) and set null on invitation delete so content survives.
 */
export const photos = pgTable(
  "photos",
  {
    id: id(),
    invitationId: uuid("invitation_id").references(() => invitations.id, {
      onDelete: "set null",
    }),
    uploaderName: text("uploader_name"),
    /** Paths are relative to UPLOADS_DIR. */
    originalPath: text("original_path").notNull(),
    displayPath: text("display_path"),
    thumbPath: text("thumb_path"),
    mime: text("mime").notNull(),
    width: integer("width"),
    height: integer("height"),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    status: photoStatus("status").notNull().default("processing"),
    error: text("error"),
    takenAt: tstz("taken_at"),
    ...timestamps,
  },
  (t) => [index("photos_status_created_idx").on(t.status, t.createdAt)],
);

/**
 * Guestbook. `signature` is SVG path data drawn on a 600×200 pad (validated by
 * `signatureSchema`); `sealed_until` makes a time capsule the couple only sees
 * from that day on. `flagged` = matched the light profanity check.
 */
export const guestbookEntries = pgTable(
  "guestbook_entries",
  {
    id: id(),
    invitationId: uuid("invitation_id").references(() => invitations.id, {
      onDelete: "set null",
    }),
    source: guestbookSource("source").notNull().default("invitation"),
    authorName: text("author_name").notNull(),
    message: text("message").notNull(),
    prompt: text("prompt"),
    signature: text("signature"),
    status: guestbookStatus("status").notNull().default("pending"),
    flagged: boolean("flagged").notNull().default(false),
    pinned: boolean("pinned").notNull().default(false),
    coupleReply: text("couple_reply"),
    repliedAt: tstz("replied_at"),
    sealedUntil: date("sealed_until", { mode: "string" }),
    approvedAt: tstz("approved_at"),
    ...timestamps,
  },
  (t) => [
    index("guestbook_status_created_idx").on(t.status, t.createdAt),
    index("guestbook_invitation_idx").on(t.invitationId),
  ],
);

/** One heart per household per entry. */
export const guestbookHearts = pgTable(
  "guestbook_hearts",
  {
    entryId: uuid("entry_id")
      .notNull()
      .references(() => guestbookEntries.id, { onDelete: "cascade" }),
    invitationId: uuid("invitation_id")
      .notNull()
      .references(() => invitations.id, { onDelete: "cascade" }),
    createdAt: tstz("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.entryId, t.invitationId] })],
);

export const songRequests = pgTable("song_requests", {
  id: id(),
  invitationId: uuid("invitation_id").references(() => invitations.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  artist: text("artist"),
  url: text("url"),
  ...timestamps,
});
