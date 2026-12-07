"use server";

import { and, eq, inArray, isNotNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { guestbookEntries } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import {
  adminEntrySchema,
  entryIdSchema,
  entryIdsSchema,
  replySchema,
} from "@/lib/validation/guestbook";

type Result = { ok: boolean; count?: number };

function revalidate() {
  revalidatePath("/admin/ksiega-gosci");
  revalidatePath("/ksiega-gosci");
}

/** Approve (or restore) entries, or hide them from guests. */
export async function setEntriesStatus(
  rawIds: unknown,
  rawStatus: unknown,
): Promise<Result> {
  await requireAdmin();
  const ids = entryIdsSchema.safeParse(rawIds);
  if (!ids.success || (rawStatus !== "approved" && rawStatus !== "hidden")) {
    return { ok: false };
  }
  const approve = rawStatus === "approved";
  const changed = await db
    .update(guestbookEntries)
    .set(
      approve
        ? { status: "approved", approvedAt: new Date(), flagged: false }
        : { status: "hidden", pinned: false },
    )
    .where(inArray(guestbookEntries.id, ids.data))
    .returning({ id: guestbookEntries.id });
  revalidate();
  return { ok: true, count: changed.length };
}

/** Permanently deletes entries (hearts cascade). */
export async function deleteEntries(rawIds: unknown): Promise<Result> {
  await requireAdmin();
  const ids = entryIdsSchema.safeParse(rawIds);
  if (!ids.success) return { ok: false };
  const rows = await db
    .delete(guestbookEntries)
    .where(inArray(guestbookEntries.id, ids.data))
    .returning({ id: guestbookEntries.id });
  revalidate();
  return { ok: true, count: rows.length };
}

/** Pinned entries go first on the guest wall and in the keepsake. */
export async function setPinned(
  rawId: unknown,
  pinned: unknown,
): Promise<Result> {
  await requireAdmin();
  const id = entryIdSchema.safeParse(rawId);
  if (!id.success || typeof pinned !== "boolean") return { ok: false };
  const rows = await db
    .update(guestbookEntries)
    .set({ pinned })
    .where(
      and(
        eq(guestbookEntries.id, id.data),
        // Only entries in the book can be pinned.
        pinned ? eq(guestbookEntries.status, "approved") : undefined,
      ),
    )
    .returning({ id: guestbookEntries.id });
  revalidate();
  return { ok: rows.length > 0 };
}

export type ReplyResult =
  { ok: true } | { ok: false; fields: Record<string, string> };

/** The couple's reply under an entry ("" removes it). */
export async function saveReply(input: unknown): Promise<ReplyResult> {
  await requireAdmin();
  const parsed = replySchema.safeParse(input);
  if (!parsed.success) return { ok: false, fields: fieldErrors(parsed.error) };
  const { id, reply } = parsed.data;
  await db
    .update(guestbookEntries)
    .set({ coupleReply: reply, repliedAt: reply ? new Date() : null })
    .where(eq(guestbookEntries.id, id));
  revalidate();
  return { ok: true };
}

/** Opens a time capsule before its day (it stays pending until approved). */
export async function unsealEntry(rawId: unknown): Promise<Result> {
  await requireAdmin();
  const id = entryIdSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const rows = await db
    .update(guestbookEntries)
    .set({ sealedUntil: null })
    .where(
      and(
        eq(guestbookEntries.id, id.data),
        isNotNull(guestbookEntries.sealedUntil),
      ),
    )
    .returning({ id: guestbookEntries.id });
  revalidate();
  return { ok: rows.length > 0 };
}

export type AddAdminEntryResult =
  { ok: true } | { ok: false; fields: Record<string, string> };

/** The couple adds an entry themselves, e.g. a transcribed paper card. */
export async function addAdminEntry(
  input: unknown,
): Promise<AddAdminEntryResult> {
  await requireAdmin();
  const parsed = adminEntrySchema.safeParse(input);
  if (!parsed.success) return { ok: false, fields: fieldErrors(parsed.error) };
  const { authorName, message, signature, approved } = parsed.data;
  await db.insert(guestbookEntries).values({
    source: "admin",
    authorName,
    message,
    signature,
    status: approved ? "approved" : "pending",
    approvedAt: approved ? new Date() : null,
  });
  revalidate();
  return { ok: true };
}
