"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { db } from "@/db";
import { guestbookEntries, guestbookHearts } from "@/db/schema";
import {
  canSeeWall,
  canWrite,
  capsuleOpensOn,
  getGuestbookSettings,
} from "@/lib/guestbook/access";
import { looksOffensive } from "@/lib/guestbook/moderation";
import {
  countOwnEntries,
  getWallPage,
  isEditable,
  type WallPage,
} from "@/lib/guestbook/queries";
import { getPhotoViewer } from "@/lib/photos/viewer";
import { clientIp, consume } from "@/lib/rate-limit";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import {
  entryIdSchema,
  guestEntrySchema,
  guestEntryUpdateSchema,
  MAX_ENTRIES_PER_INVITATION,
  wallPageSchema,
} from "@/lib/validation/guestbook";

export type AddEntryResult =
  | { ok: true; outcome: "pending" | "published" | "capsule" }
  | {
      ok: false;
      error: "fields" | "rate" | "limit" | "closed" | "session";
      fields?: Record<string, string>;
    };

function revalidate() {
  revalidatePath("/ksiega-gosci");
  revalidatePath("/admin/ksiega-gosci");
}

/** A household, a table-QR guest or an admin (from the guest site) writes an entry. */
export async function addEntry(input: unknown): Promise<AddEntryResult> {
  const viewer = await getPhotoViewer();
  if (!viewer) return { ok: false, error: "session" };
  const s = await getGuestbookSettings();
  if (!canWrite(viewer, s)) return { ok: false, error: "closed" };

  const parsed = guestEntrySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "fields", fields: fieldErrors(parsed.error) };
  }

  if (viewer.kind !== "admin") {
    const key =
      viewer.kind === "invitation"
        ? viewer.invitationId
        : `table:${clientIp(await headers())}`;
    if (!(await consume("guestbook", key)).ok) {
      return { ok: false, error: "rate" };
    }
  }
  if (
    viewer.kind === "invitation" &&
    (await countOwnEntries(viewer.invitationId)) >= MAX_ENTRIES_PER_INVITATION
  ) {
    return { ok: false, error: "limit" };
  }

  const { authorName, message, prompt, signature, capsule } = parsed.data;
  const flagged = looksOffensive(authorName, message);
  const isAdmin = viewer.kind === "admin";
  // Capsules are letters to the couple: they start pending, so opening one
  // early never puts it on the guest wall without the couple's approval.
  const status =
    !capsule && (isAdmin || (!s.moderation && !flagged))
      ? "approved"
      : "pending";

  await db.insert(guestbookEntries).values({
    invitationId: viewer.kind === "invitation" ? viewer.invitationId : null,
    source: viewer.kind,
    authorName,
    message,
    prompt,
    signature,
    flagged,
    status,
    approvedAt: status === "approved" ? new Date() : null,
    sealedUntil: capsule ? capsuleOpensOn(s.weddingDate) : null,
  });
  revalidate();
  return {
    ok: true,
    outcome: capsule
      ? "capsule"
      : status === "approved"
        ? "published"
        : "pending",
  };
}

export type UpdateEntryResult =
  | { ok: true }
  | { ok: false; error: "fields" | "locked"; fields?: Record<string, string> };

/** A household edits its own entry (while pending or shortly after writing). */
export async function updateOwnEntry(
  input: unknown,
): Promise<UpdateEntryResult> {
  const viewer = await getPhotoViewer();
  if (viewer?.kind !== "invitation") return { ok: false, error: "locked" };
  const parsed = guestEntryUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "fields", fields: fieldErrors(parsed.error) };
  }
  const { id, authorName, message, signature } = parsed.data;

  const row = await db.query.guestbookEntries.findFirst({
    columns: { status: true, createdAt: true },
    where: and(
      eq(guestbookEntries.id, id),
      eq(guestbookEntries.invitationId, viewer.invitationId),
    ),
  });
  if (!row || !isEditable(row)) return { ok: false, error: "locked" };

  const s = await getGuestbookSettings();
  const flagged = looksOffensive(authorName, message);
  // Changed text goes back to the couple when they moderate (or it now looks off).
  const status =
    row.status === "hidden"
      ? "hidden"
      : s.moderation || flagged
        ? "pending"
        : row.status;

  await db
    .update(guestbookEntries)
    .set({
      authorName,
      message,
      signature,
      flagged,
      status,
      approvedAt: status === "approved" ? undefined : null,
    })
    .where(
      and(
        eq(guestbookEntries.id, id),
        eq(guestbookEntries.invitationId, viewer.invitationId),
      ),
    );
  revalidate();
  return { ok: true };
}

/** A household removes its own entry, any time (it's their words). */
export async function deleteOwnEntry(rawId: unknown): Promise<{ ok: boolean }> {
  const viewer = await getPhotoViewer();
  const id = entryIdSchema.safeParse(rawId);
  if (viewer?.kind !== "invitation" || !id.success) return { ok: false };
  const rows = await db
    .delete(guestbookEntries)
    .where(
      and(
        eq(guestbookEntries.id, id.data),
        eq(guestbookEntries.invitationId, viewer.invitationId),
      ),
    )
    .returning({ id: guestbookEntries.id });
  if (rows.length === 0) return { ok: false };
  revalidate();
  return { ok: true };
}

/** Heart or un-heart an entry on the wall (households only, one each). */
export async function toggleHeart(
  rawId: unknown,
): Promise<{ ok: boolean; hearted: boolean }> {
  const viewer = await getPhotoViewer();
  const id = entryIdSchema.safeParse(rawId);
  if (viewer?.kind !== "invitation" || !id.success) {
    return { ok: false, hearted: false };
  }
  if (!canSeeWall(viewer, await getGuestbookSettings())) {
    return { ok: false, hearted: false };
  }
  const entry = await db.query.guestbookEntries.findFirst({
    columns: { id: true },
    where: and(
      eq(guestbookEntries.id, id.data),
      eq(guestbookEntries.status, "approved"),
      isNull(guestbookEntries.sealedUntil),
    ),
  });
  if (!entry) return { ok: false, hearted: false };

  const removed = await db
    .delete(guestbookHearts)
    .where(
      and(
        eq(guestbookHearts.entryId, entry.id),
        eq(guestbookHearts.invitationId, viewer.invitationId),
      ),
    )
    .returning({ entryId: guestbookHearts.entryId });
  if (removed.length === 0) {
    await db
      .insert(guestbookHearts)
      .values({ entryId: entry.id, invitationId: viewer.invitationId })
      .onConflictDoNothing();
  }
  revalidatePath("/admin/ksiega-gosci");
  return { ok: true, hearted: removed.length === 0 };
}

/** Next page of the wall ("Pokaż więcej wpisów"). */
export async function loadWallPage(rawPage: unknown): Promise<WallPage | null> {
  const viewer = await getPhotoViewer();
  const page = wallPageSchema.safeParse(rawPage);
  if (!viewer || !page.success) return null;
  if (!canSeeWall(viewer, await getGuestbookSettings())) return null;
  return getWallPage(viewer, page.data);
}
