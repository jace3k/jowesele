import { doublePrecision, pgTable, smallint, text } from "drizzle-orm/pg-core";
import { id, timestamps } from "./_shared";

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
