"use server";

import { eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  crewMembers,
  events,
  scheduleItemCrew,
  scheduleItems,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { generateToken } from "@/lib/tokens";
import { crewMemberSchema } from "@/lib/validation/crew";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import { scheduleItemSchema, shiftSchema } from "@/lib/validation/schedule";

export type PlanResult =
  | { ok: true }
  | { ok: false; error: "invalid"; fields: Record<string, string> }
  | { ok: false; error: "notFound" };

const idSchema = z.uuid();

function revalidate() {
  revalidatePath("/admin/plan");
  // Guest timeline; helper pages render per request (no cache to clear).
  revalidatePath("/plan");
}

/** Creates (`rawId` null) or updates a step, replacing its helpers. */
export async function saveScheduleItem(
  rawId: unknown,
  input: unknown,
): Promise<PlanResult> {
  await requireAdmin();
  const id = rawId === null ? null : idSchema.safeParse(rawId);
  if (id && !id.success) return { ok: false, error: "notFound" };
  const parsed = scheduleItemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid", fields: fieldErrors(parsed.error) };
  }
  const { crewIds, ...data } = parsed.data;
  const crew = [...new Set(crewIds)];

  const result = await db.transaction(async (tx) => {
    const event = await tx.query.events.findFirst({
      columns: { id: true },
      where: eq(events.id, data.eventId),
    });
    if (!event) return "notFound" as const;
    if (crew.length > 0) {
      const known = await tx
        .select({ id: crewMembers.id })
        .from(crewMembers)
        .where(inArray(crewMembers.id, crew));
      if (known.length !== crew.length) return "notFound" as const;
    }

    let itemId: string;
    if (id) {
      const updated = await tx
        .update(scheduleItems)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(scheduleItems.id, id.data))
        .returning({ id: scheduleItems.id });
      if (!updated[0]) return "notFound" as const;
      itemId = updated[0].id;
      await tx
        .delete(scheduleItemCrew)
        .where(eq(scheduleItemCrew.scheduleItemId, itemId));
    } else {
      const [created] = await tx
        .insert(scheduleItems)
        .values(data)
        .returning({ id: scheduleItems.id });
      if (!created) throw new Error("insert failed");
      itemId = created.id;
    }
    if (crew.length > 0) {
      await tx
        .insert(scheduleItemCrew)
        .values(
          crew.map((crewMemberId) => ({
            scheduleItemId: itemId,
            crewMemberId,
          })),
        );
    }
    return "ok" as const;
  });

  if (result !== "ok") return { ok: false, error: result };
  revalidate();
  return { ok: true };
}

export async function deleteScheduleItem(
  rawId: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const deleted = await db
    .delete(scheduleItems)
    .where(eq(scheduleItems.id, id.data))
    .returning({ id: scheduleItems.id });
  revalidate();
  return { ok: deleted.length > 0 };
}

/**
 * Moves a step and every later step of the same event by N minutes, in one
 * statement. "Later" uses the planner's own order (start, then sort order,
 * then id), so steps at the same minute keep their relative order.
 */
export async function shiftScheduleItems(
  input: unknown,
): Promise<
  | { ok: true; moved: number }
  | { ok: false; error: "invalid"; fields: Record<string, string> }
  | { ok: false; error: "notFound" }
> {
  await requireAdmin();
  const parsed = shiftSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid", fields: fieldErrors(parsed.error) };
  }
  const { itemId, minutes } = parsed.data;
  // The anchor is compared inside SQL so its timestamp keeps full precision.
  const rows = await db
    .update(scheduleItems)
    .set({
      startsAt: sql`${scheduleItems.startsAt} + make_interval(mins => ${minutes}::int)`,
      updatedAt: new Date(),
    })
    .where(
      sql`(${scheduleItems.eventId}, ${scheduleItems.startsAt}, ${scheduleItems.sortOrder}, ${scheduleItems.id})
          >= (SELECT a.event_id, a.starts_at, a.sort_order, a.id
                FROM schedule_items a WHERE a.id = ${itemId})
          AND ${scheduleItems.eventId} =
              (SELECT a.event_id FROM schedule_items a WHERE a.id = ${itemId})`,
    )
    .returning({ id: scheduleItems.id });

  if (rows.length === 0) return { ok: false, error: "notFound" };
  revalidate();
  return { ok: true, moved: rows.length };
}

/** Creates (`rawId` null) or updates a helper. New helpers get a link token. */
export async function saveCrewMember(
  rawId: unknown,
  input: unknown,
): Promise<PlanResult> {
  await requireAdmin();
  const id = rawId === null ? null : idSchema.safeParse(rawId);
  if (id && !id.success) return { ok: false, error: "notFound" };
  const parsed = crewMemberSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid", fields: fieldErrors(parsed.error) };
  }
  if (id) {
    const updated = await db
      .update(crewMembers)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(crewMembers.id, id.data))
      .returning({ id: crewMembers.id });
    if (updated.length === 0) return { ok: false, error: "notFound" };
  } else {
    const [last] = await db
      .select({ max: sql<number>`coalesce(max(${crewMembers.sortOrder}), 0)` })
      .from(crewMembers);
    await db.insert(crewMembers).values({
      ...parsed.data,
      token: generateToken(),
      sortOrder: Number(last?.max ?? 0) + 1,
    });
  }
  revalidate();
  return { ok: true };
}

/** Deletes a helper; their step assignments cascade. Their link stops working. */
export async function deleteCrewMember(
  rawId: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const deleted = await db
    .delete(crewMembers)
    .where(eq(crewMembers.id, id.data))
    .returning({ id: crewMembers.id });
  revalidate();
  return { ok: deleted.length > 0 };
}

/** Issues a new link token; the old link stops working at once. */
export async function regenerateCrewToken(
  rawId: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const updated = await db
    .update(crewMembers)
    .set({ token: generateToken(), updatedAt: new Date() })
    .where(eq(crewMembers.id, id.data))
    .returning({ id: crewMembers.id });
  revalidate();
  return { ok: updated.length > 0 };
}
