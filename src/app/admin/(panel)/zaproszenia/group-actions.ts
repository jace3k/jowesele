"use server";

import { and, asc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  invitationGroups,
  invitations,
  invitationSubgroups,
} from "@/db/schema";
import { pruneSubgroups } from "@/lib/admin/subgroups";
import { requireAdmin } from "@/lib/auth/session";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import {
  boardLayoutSchema,
  groupColors,
  invitationGroupSchema,
} from "@/lib/validation/invitation-group";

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
  const deleted = await db.transaction(async (tx) => {
    // Their order meant something only inside this group.
    await tx
      .update(invitations)
      .set({ boardOrder: null })
      .where(eq(invitations.groupId, id.data));
    return tx
      .delete(invitationGroups)
      .where(eq(invitationGroups.id, id.data))
      .returning({ id: invitationGroups.id });
  });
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
  const updated = await db.transaction(async (tx) => {
    const chosen = inArray(invitations.id, [...new Set(ids.data)]);
    // Leaving a group means leaving its subgroup and tile order too.
    await tx
      .update(invitations)
      .set({ subgroupId: null, boardOrder: null })
      .where(
        and(
          chosen,
          sql`${invitations.groupId} is distinct from ${groupId.data}::uuid`,
        ),
      );
    const rows = await tx
      .update(invitations)
      .set({ groupId: groupId.data })
      .where(chosen)
      .returning({ id: invitations.id });
    await pruneSubgroups(tx);
    return rows;
  });
  revalidate();
  for (const { id } of updated) revalidatePath(`/admin/zaproszenia/${id}`);
  return { ok: updated.length > 0 };
}

const idsSchema = z.array(z.uuid()).min(1).max(500);
const colorSchema = z.enum(groupColors);

/** Gathers invitations of one group into a new subgroup, placed last. */
export async function createSubgroup(
  rawIds: unknown,
  rawColor: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const ids = idsSchema.safeParse(rawIds);
  const color = colorSchema.safeParse(rawColor);
  if (!ids.success || !color.success) return { ok: false };
  const unique = [...new Set(ids.data)];

  const ok = await db.transaction(async (tx) => {
    const rows = await tx
      .select({ groupId: invitations.groupId })
      .from(invitations)
      .where(inArray(invitations.id, unique));
    const groupId = rows[0]?.groupId;
    if (
      !groupId ||
      rows.length !== unique.length ||
      rows.some((r) => r.groupId !== groupId)
    ) {
      return false;
    }
    const [last] = await tx
      .select({
        max: sql<number>`coalesce(max(${invitationSubgroups.sortOrder}), -1)`,
      })
      .from(invitationSubgroups)
      .where(eq(invitationSubgroups.groupId, groupId));
    const [created] = await tx
      .insert(invitationSubgroups)
      .values({
        groupId,
        color: color.data,
        sortOrder: Number(last?.max ?? -1) + 1,
      })
      .returning({ id: invitationSubgroups.id });
    if (!created) throw new Error("insert failed");
    await tx
      .update(invitations)
      .set({ subgroupId: created.id, boardOrder: null })
      .where(inArray(invitations.id, unique));
    await pruneSubgroups(tx);
    return true;
  });
  if (ok) revalidate();
  return { ok };
}

/** Moves invitations into a subgroup of their own group (null = out of any). */
export async function setInvitationsSubgroup(
  rawIds: unknown,
  rawSubgroupId: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const ids = idsSchema.safeParse(rawIds);
  const subgroupId = z.uuid().nullable().safeParse(rawSubgroupId);
  if (!ids.success || !subgroupId.success) return { ok: false };

  const ok = await db.transaction(async (tx) => {
    const subgroup = subgroupId.data
      ? await tx.query.invitationSubgroups.findFirst({
          columns: { groupId: true },
          where: eq(invitationSubgroups.id, subgroupId.data),
        })
      : null;
    if (subgroup === undefined) return false;
    const moved = await tx
      .update(invitations)
      .set({ subgroupId: subgroupId.data, boardOrder: null })
      .where(
        and(
          inArray(invitations.id, [...new Set(ids.data)]),
          subgroup ? eq(invitations.groupId, subgroup.groupId) : undefined,
        ),
      )
      .returning({ id: invitations.id });
    await pruneSubgroups(tx);
    return moved.length > 0;
  });
  if (ok) revalidate();
  return { ok };
}

export async function setSubgroupColor(
  rawId: unknown,
  rawColor: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  const color = colorSchema.safeParse(rawColor);
  if (!id.success || !color.success) return { ok: false };
  const updated = await db
    .update(invitationSubgroups)
    .set({ color: color.data })
    .where(eq(invitationSubgroups.id, id.data))
    .returning({ id: invitationSubgroups.id });
  revalidate();
  return { ok: updated.length > 0 };
}

/** Removes a subgroup; its invitations stay in the group, after the others. */
export async function dissolveSubgroup(
  rawId: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const deleted = await db.transaction(async (tx) => {
    await tx
      .update(invitations)
      .set({ boardOrder: null })
      .where(eq(invitations.subgroupId, id.data));
    return tx
      .delete(invitationSubgroups)
      .where(eq(invitationSubgroups.id, id.data))
      .returning({ id: invitationSubgroups.id });
  });
  revalidate();
  return { ok: deleted.length > 0 };
}

/**
 * Saves the order of one group's subgroups and tiles (groupId null = the
 * ungrouped tiles). Invitations that have left the group meanwhile are skipped.
 */
export async function arrangeGroup(input: unknown): Promise<{ ok: boolean }> {
  await requireAdmin();
  const parsed = boardLayoutSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { groupId, subgroups, loose } = parsed.data;

  const ok = await db.transaction(async (tx) => {
    const own = groupId
      ? await tx
          .select({ id: invitationSubgroups.id })
          .from(invitationSubgroups)
          .where(eq(invitationSubgroups.groupId, groupId))
      : [];
    const ownIds = new Set(own.map((s) => s.id));
    // A subgroup was removed elsewhere: let the client reload.
    if (subgroups.some((s) => !ownIds.has(s.id))) return false;

    const inGroup = groupId
      ? eq(invitations.groupId, groupId)
      : isNull(invitations.groupId);
    const place = async (subgroupId: string | null, ids: string[]) => {
      for (const [boardOrder, id] of ids.entries()) {
        await tx
          .update(invitations)
          .set({ subgroupId, boardOrder })
          .where(and(eq(invitations.id, id), inGroup));
      }
    };
    for (const [sortOrder, s] of subgroups.entries()) {
      await tx
        .update(invitationSubgroups)
        .set({ sortOrder })
        .where(eq(invitationSubgroups.id, s.id));
      await place(s.id, s.invitationIds);
    }
    await place(null, loose);
    await pruneSubgroups(tx);
    return true;
  });
  if (ok) revalidate();
  return { ok };
}
