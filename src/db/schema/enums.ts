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
