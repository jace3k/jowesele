"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { invitationLogistics } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { noteHandledSchema } from "@/lib/validation/dashboard";

type Result = { ok: boolean };

/** Mark a household's note handled, or put it back on the open list. */
export async function setNoteHandled(input: unknown): Promise<Result> {
  await requireAdmin();
  const parsed = noteHandledSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { invitationId, handled } = parsed.data;
  const changed = await db
    .update(invitationLogistics)
    .set({ notesHandledAt: handled ? new Date() : null })
    .where(eq(invitationLogistics.invitationId, invitationId))
    .returning({ id: invitationLogistics.invitationId });
  revalidatePath("/admin");
  return { ok: changed.length > 0 };
}
