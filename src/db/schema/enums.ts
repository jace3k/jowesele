import { pgEnum } from "drizzle-orm/pg-core";

export const rsvpStatus = pgEnum("rsvp_status", [
  "pending",
  "attending",
  "declined",
]);
export const diet = pgEnum("diet", [
  "standard",
  "vegetarian",
  "vegan",
  "gluten_free",
  "other",
]);
export const transportMode = pgEnum("transport_mode", [
  "own",
  "bus",
  "need_ride",
  "offer_ride",
]);
export const photoStatus = pgEnum("photo_status", [
  "processing",
  "ready",
  "failed",
  "hidden",
]);
export const notificationChannel = pgEnum("notification_channel", [
  "email",
  "sms",
]);
export const notificationStatus = pgEnum("notification_status", [
  "queued",
  "sent",
  "failed",
  "skipped",
]);
export const tableShape = pgEnum("table_shape", ["round", "rect"]);
export const guestbookStatus = pgEnum("guestbook_status", [
  "pending",
  "approved",
  "hidden",
]);
/** Who wrote the entry: a household, a table-QR session, or the couple (transcribed card). */
export const guestbookSource = pgEnum("guestbook_source", [
  "invitation",
  "table",
  "admin",
]);
/** Guest wish ("please play"), the couple's must-play, or a "please don't play". */
export const songKind = pgEnum("song_kind", [
  "request",
  "must_play",
  "do_not_play",
]);
export const songSource = pgEnum("song_source", [
  "invitation",
  "table",
  "admin",
]);
export const songStatus = pgEnum("song_status", [
  "pending",
  "approved",
  "hidden",
]);
/** What the DJ / couple decided; independent of moderation. */
export const songDjStatus = pgEnum("song_dj_status", [
  "new",
  "planned",
  "played",
  "rejected",
]);
/** Streaming link parsed server-side into platform + id (lib/music/links.ts). */
export const songPlatform = pgEnum("song_platform", [
  "spotify",
  "youtube",
  "tidal",
  "apple_music",
]);

/** Accent colour of an invitation group (admin list only). */
export const groupColor = pgEnum("group_color", [
  "sage",
  "teal",
  "sky",
  "indigo",
  "plum",
  "rose",
  "amber",
  "slate",
  "brown",
  "orange",
  "yellow",
  "lime",
  "cyan",
  "blue",
  "violet",
  "pink",
]);
