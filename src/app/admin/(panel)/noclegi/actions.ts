"use server";

import { asc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { accommodations, invitations } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import {
  accommodationSchema,
  assignAccommodationSchema,
  moveAccommodationSchema,
} from "@/lib/validation/accommodation";
import { fieldErrors } from "@/lib/validation/invitation-admin";

export type AccommodationResult =
  | { ok: true }
  | { ok: false; error: "invalid"; fields: Record<string, string> }
  | { ok: false; error: "notFound" };

const idSchema = z.uuid();

function revalidate() {
  revalidatePath("/admin/noclegi");
  revalidatePath("/admin/zaproszenia");
}

/** Creates (`rawId` null) or updates a place; new places go last. */
export async function saveAccommodation(
  rawId: unknown,
  input: unknown,
): Promise<AccommodationResult> {
  await requireAdmin();
  const id = rawId === null ? null : idSchema.safeParse(rawId);
  if (id && !id.success) return { ok: false, error: "notFound" };
  const parsed = accommodationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid", fields: fieldErrors(parsed.error) };
  }

  if (id) {
    const updated = await db
      .update(accommodations)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(accommodations.id, id.data))
      .returning({ id: accommodations.id });
    if (updated.length === 0) return { ok: false, error: "notFound" };
  } else {
    const [last] = await db
      .select({
        max: sql<number>`coalesce(max(${accommodations.sortOrder}), 0)`,
      })
      .from(accommodations);
    await db
      .insert(accommodations)
      .values({ ...parsed.data, sortOrder: Number(last?.max ?? 0) + 1 });
  }
  revalidate();
  return { ok: true };
}

/** Deletes a place; invitations assigned to it lose the assignment. */
export async function deleteAccommodation(
  rawId: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const deleted = await db
    .delete(accommodations)
    .where(eq(accommodations.id, id.data))
    .returning({ id: accommodations.id });
  revalidate();
  return { ok: deleted.length > 0 };
}

/** Moves a place one step up or down (the order guests see). */
export async function moveAccommodation(
  input: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const parsed = moveAccommodationSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { id, direction } = parsed.data;

  const ok = await db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: accommodations.id })
      .from(accommodations)
      .orderBy(asc(accommodations.sortOrder), asc(accommodations.name))
      .for("update");
    const from = rows.findIndex((r) => r.id === id);
    if (from === -1) return false;
    const to = direction === "up" ? from - 1 : from + 1;
    if (to < 0 || to >= rows.length) return true; // already at the edge
    const order = rows.map((r) => r.id);
    [order[from], order[to]] = [order[to]!, order[from]!];
    // Renumber all: older rows may share a sort order.
    for (const [i, rowId] of order.entries()) {
      await tx
        .update(accommodations)
        .set({ sortOrder: i + 1 })
        .where(eq(accommodations.id, rowId));
    }
    return true;
  });

  revalidate();
  return { ok };
}

/** Sets or clears the place assigned to (and printed on) an invitation. */
export async function assignAccommodation(
  input: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const parsed = assignAccommodationSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { invitationId, accommodationId } = parsed.data;

  if (accommodationId) {
    const place = await db.query.accommodations.findFirst({
      columns: { id: true },
      where: eq(accommodations.id, accommodationId),
    });
    if (!place) return { ok: false };
  }
  const updated = await db
    .update(invitations)
    .set({ accommodationId, updatedAt: new Date() })
    .where(eq(invitations.id, invitationId))
    .returning({ id: invitations.id });
  revalidate();
  return { ok: updated.length > 0 };
}
