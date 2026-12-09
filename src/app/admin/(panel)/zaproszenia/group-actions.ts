"use server";

import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { invitationGroups, invitations } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import { invitationGroupSchema } from "@/lib/validation/invitation-group";

export type SaveGroupResult =
  | { ok: true; id: string }
  | { ok: false; error: "invalid"; fields: Record<string, string> }
  | { ok: false; error: "notFound" };

const idSchema = z.uuid();

function revalidate() {
  revalidatePath("/admin/zaproszenia");
}

/** Creates a group (id null) or updates one; names are unique, case ignored. */
export async function saveInvitationGroup(
  rawId: unknown,
  input: unknown,
): Promise<SaveGroupResult> {
  await requireAdmin();
  const id = rawId === null ? null : idSchema.safeParse(rawId);
  if (id && !id.success) return { ok: false, error: "notFound" };
  const parsed = invitationGroupSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid", fields: fieldErrors(parsed.error) };
  }
  const { name, color } = parsed.data;

  const clash = await db.query.invitationGroups.findFirst({
    columns: { id: true },
    where: and(
      sql`lower(${invitationGroups.name}) = lower(${name})`,
      id ? ne(invitationGroups.id, id.data) : undefined,
    ),
  });
  if (clash) {
    return {
      ok: false,
      error: "invalid",
      fields: { name: "Grupa o tej nazwie już istnieje" },
    };
  }

  if (id) {
    const updated = await db
      .update(invitationGroups)
      .set({ name, color })
      .where(eq(invitationGroups.id, id.data))
      .returning({ id: invitationGroups.id });
    if (updated.length === 0) return { ok: false, error: "notFound" };
    revalidate();
    return { ok: true, id: id.data };
  }

  const [last] = await db
    .select({
      max: sql<number>`coalesce(max(${invitationGroups.sortOrder}), -1)`,
    })
    .from(invitationGroups);
  const [created] = await db
    .insert(invitationGroups)
    .values({ name, color, sortOrder: Number(last?.max ?? -1) + 1 })
    .returning({ id: invitationGroups.id });
  if (!created) throw new Error("insert failed");
  revalidate();
  return { ok: true, id: created.id };
}

/** Deletes a group; its invitations become ungrouped (FK on delete set null). */
export async function deleteInvitationGroup(
  rawId: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const deleted = await db
    .delete(invitationGroups)
    .where(eq(invitationGroups.id, id.data))
    .returning({ id: invitationGroups.id });
  revalidate();
  return { ok: deleted.length > 0 };
}

/** Moves a group one place up or down; rewrites sort_order as 0..n-1. */
export async function moveInvitationGroup(
  rawId: unknown,
  rawBy: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  const by = z.union([z.literal(-1), z.literal(1)]).safeParse(rawBy);
  if (!id.success || !by.success) return { ok: false };

  const ok = await db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: invitationGroups.id })
      .from(invitationGroups)
      .orderBy(
        asc(invitationGroups.sortOrder),
        asc(invitationGroups.createdAt),
      );
    const i = rows.findIndex((r) => r.id === id.data);
    const j = i + by.data;
    if (i < 0 || j < 0 || j >= rows.length) return false;
    [rows[i], rows[j]] = [rows[j]!, rows[i]!];
    for (const [sortOrder, row] of rows.entries()) {
      await tx
        .update(invitationGroups)
        .set({ sortOrder })
        .where(eq(invitationGroups.id, row.id));
    }
    return true;
  });
  if (ok) revalidate();
  return { ok };
}

/** Puts invitations into a group (null = ungrouped). */
export async function setInvitationsGroup(
  rawIds: unknown,
  rawGroupId: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const ids = z.array(z.uuid()).min(1).max(500).safeParse(rawIds);
  const groupId = z.uuid().nullable().safeParse(rawGroupId);
  if (!ids.success || !groupId.success) return { ok: false };
  if (groupId.data) {
    const group = await db.query.invitationGroups.findFirst({
      columns: { id: true },
      where: eq(invitationGroups.id, groupId.data),
    });
    if (!group) return { ok: false };
  }
  const updated = await db
    .update(invitations)
    .set({ groupId: groupId.data })
    .where(inArray(invitations.id, [...new Set(ids.data)]))
    .returning({ id: invitations.id });
  revalidate();
  for (const { id } of updated) revalidatePath(`/admin/zaproszenia/${id}`);
  return { ok: updated.length > 0 };
}
