import {
  boolean,
  doublePrecision,
  pgTable,
  smallint,
  text,
} from "drizzle-orm/pg-core";
import { id, timestamps, tstz } from "./_shared";

export const faqItems = pgTable("faq_items", {
  id: id(),
  question: text("question").notNull(),
  /** Markdown */
  answer: text("answer").notNull(),
  sortOrder: smallint("sort_order").notNull().default(0),
  published: boolean("published").notNull().default(true),
  ...timestamps,
});

export const accommodations = pgTable("accommodations", {
  id: id(),
  name: text("name").notNull(),
  address: text("address"),
  distanceKm: doublePrecision("distance_km"),
  url: text("url"),
  phone: text("phone"),
  discountCode: text("discount_code"),
  notes: text("notes"),
  /** Beds the couple reserved there; null = not tracked. */
  capacity: smallint("capacity"),
  sortOrder: smallint("sort_order").notNull().default(0),
  ...timestamps,
});

export const announcements = pgTable("announcements", {
  id: id(),
  title: text("title").notNull(),
  /** Markdown */
  body: text("body").notNull(),
  /** Null = draft. */
  publishedAt: tstz("published_at"),
  pinned: boolean("pinned").notNull().default(false),
  notifyEmail: boolean("notify_email").notNull().default(false),
  notifySms: boolean("notify_sms").notNull().default(false),
  ...timestamps,
});
