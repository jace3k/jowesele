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
import {
  guestbookSource,
  guestbookStatus,
  photoStatus,
  songDjStatus,
  songKind,
  songPlatform,
  songSource,
  songStatus,
} from "./enums";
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

/**
 * Music wishes. `link_platform` + `link_id` come from a pasted streaming link
 * (parsed server-side, the URL itself is not stored); `normalized_key` is the
 * folded "title|artist" used to spot duplicates.
 */
export const songRequests = pgTable(
  "song_requests",
  {
    id: id(),
    invitationId: uuid("invitation_id").references(() => invitations.id, {
      onDelete: "set null",
    }),
    kind: songKind("kind").notNull().default("request"),
    source: songSource("source").notNull().default("invitation"),
    title: text("title").notNull(),
    artist: text("artist"),
    linkPlatform: songPlatform("link_platform"),
    linkId: text("link_id"),
    requesterName: text("requester_name"),
    dedication: text("dedication"),
    status: songStatus("status").notNull().default("approved"),
    djStatus: songDjStatus("dj_status").notNull().default("new"),
    normalizedKey: text("normalized_key").notNull().default(""),
    flagged: boolean("flagged").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index("song_requests_status_kind_idx").on(t.status, t.kind),
    index("song_requests_invitation_idx").on(t.invitationId),
    index("song_requests_key_idx").on(t.normalizedKey),
  ],
);

/** One vote per household per request. */
export const songVotes = pgTable(
  "song_votes",
  {
    requestId: uuid("request_id")
      .notNull()
      .references(() => songRequests.id, { onDelete: "cascade" }),
    invitationId: uuid("invitation_id")
      .notNull()
      .references(() => invitations.id, { onDelete: "cascade" }),
    createdAt: tstz("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.requestId, t.invitationId] })],
);

/**
 * The couple's key moments (entrance, first dance, cake…), shown to guests in
 * `position` order. `surprise` hides the song from guests (label only).
 */
export const musicMoments = pgTable("music_moments", {
  id: id(),
  position: integer("position").notNull().default(0),
  label: text("label").notNull(),
  title: text("title"),
  artist: text("artist"),
  linkPlatform: songPlatform("link_platform"),
  linkId: text("link_id"),
  note: text("note"),
  surprise: boolean("surprise").notNull().default(false),
  ...timestamps,
});
