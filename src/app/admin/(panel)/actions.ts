"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { adminTasks, adminUsers, invitationLogistics } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import {
  noteHandledSchema,
  taskDoneSchema,
  taskIdSchema,
  taskInputSchema,
  taskUpdateSchema,
  type TaskInput,
} from "@/lib/validation/dashboard";
import { fieldErrors } from "@/lib/validation/invitation-admin";

type Result = { ok: boolean };
export type TaskResult = { ok: boolean; errors?: Record<string, string> };

/** An assignee must be an existing admin (null = both of us). */
async function validAssignee(id: string | null): Promise<boolean> {
  if (id === null) return true;
  const row = await db.query.adminUsers.findFirst({
    where: eq(adminUsers.id, id),
    columns: { id: true },
  });
  return row !== undefined;
}

const taskValues = (data: TaskInput) => ({
  title: data.title,
  dueOn: data.dueOn,
  assigneeId: data.assigneeId,
});

/** Add one of the couple's own tasks. */
export async function createTask(input: unknown): Promise<TaskResult> {
  const session = await requireAdmin();
  const parsed = taskInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  if (!(await validAssignee(parsed.data.assigneeId))) return { ok: false };
  await db
    .insert(adminTasks)
    .values({ ...taskValues(parsed.data), createdBy: session.user.id });
  revalidatePath("/admin");
  return { ok: true };
}

/** Change a task's title, due date or assignee. */
export async function updateTask(input: unknown): Promise<TaskResult> {
  await requireAdmin();
  const parsed = taskUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  if (!(await validAssignee(parsed.data.assigneeId))) return { ok: false };
  const changed = await db
    .update(adminTasks)
    .set(taskValues(parsed.data))
    .where(eq(adminTasks.id, parsed.data.id))
    .returning({ id: adminTasks.id });
  revalidatePath("/admin");
  return { ok: changed.length > 0 };
}

/** Tick a task off, or put it back on the open list. */
export async function setTaskDone(input: unknown): Promise<Result> {
  await requireAdmin();
  const parsed = taskDoneSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const changed = await db
    .update(adminTasks)
    .set({ doneAt: parsed.data.done ? new Date() : null })
    .where(eq(adminTasks.id, parsed.data.id))
    .returning({ id: adminTasks.id });
  revalidatePath("/admin");
  return { ok: changed.length > 0 };
}

/** Delete a task for good. */
export async function deleteTask(rawId: unknown): Promise<Result> {
  await requireAdmin();
  const id = taskIdSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const deleted = await db
    .delete(adminTasks)
    .where(eq(adminTasks.id, id.data))
    .returning({ id: adminTasks.id });
  revalidatePath("/admin");
  return { ok: deleted.length > 0 };
}

/** Mark a household's note handled, or put it back on the open list. */
export async function setNoteHandled(
  input: unknown,
): Promise<{ ok: boolean; stale?: boolean }> {
  await requireAdmin();
  const parsed = noteHandledSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { invitationId, handled, seenUpdatedAt } = parsed.data;
  // Only the version the admin saw: compared at millisecond precision, as
  // backfilled values carry microseconds the browser never received.
  const sameNote = seenUpdatedAt
    ? sql`date_trunc('milliseconds', ${invitationLogistics.notesUpdatedAt}) = ${seenUpdatedAt}::timestamptz`
    : isNull(invitationLogistics.notesUpdatedAt);
  const changed = await db
    .update(invitationLogistics)
    .set({ notesHandledAt: handled ? new Date() : null })
    .where(and(eq(invitationLogistics.invitationId, invitationId), sameNote))
    .returning({ id: invitationLogistics.invitationId });
  revalidatePath("/admin");
  return changed.length > 0 ? { ok: true } : { ok: false, stale: true };
}
