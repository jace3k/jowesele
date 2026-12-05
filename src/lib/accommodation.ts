import "server-only";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { accommodations } from "@/db/schema";

export type PrimaryHotel = { name: string; address: string | null };

/**
 * The hotel a household gets when it answers "needs accommodation": the
 * first entry of the couple's accommodation list (lowest sort order).
 */
export async function getPrimaryHotel(): Promise<PrimaryHotel | null> {
  const [hotel] = await db
    .select({ name: accommodations.name, address: accommodations.address })
    .from(accommodations)
    .orderBy(asc(accommodations.sortOrder), asc(accommodations.createdAt))
    .limit(1);
  return hotel ?? null;
}
