import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps, tstz } from "./_shared";
import { photoStatus } from "./enums";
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

export const guestbookEntries = pgTable("guestbook_entries", {
  id: id(),
  invitationId: uuid("invitation_id").references(() => invitations.id, {
    onDelete: "set null",
  }),
  authorName: text("author_name").notNull(),
  message: text("message").notNull(),
  approved: boolean("approved").notNull().default(false),
  ...timestamps,
});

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
