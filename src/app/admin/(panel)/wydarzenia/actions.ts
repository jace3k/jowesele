"use server";

import { and, eq, inArray, like, notInArray, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  events,
  guests,
  invitationEvents,
  invitations,
  rsvpResponses,
  scheduleItems,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { foldText } from "@/lib/text";
import {
  adminEventSchema,
  createEventSchema,
  eventInvitationsSchema,
  type AdminEventData,
} from "@/lib/validation/event-admin";
import { fieldErrors } from "@/lib/validation/invitation-admin";

export type SaveEventResult =
  | { ok: true; id: string }
  | { ok: false; error: "invalid"; fields: Record<string, string> }
  | { ok: false; error: "notFound" };

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const idSchema = z.uuid();

/** "Przyjęcie weselne" → "przyjecie-weselne" */
const slugify = (name: string) =>
  foldText(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "") || "wydarzenie";

/** A slug no other event uses: "poprawiny", "poprawiny-2", … */
async function uniqueSlug(tx: Tx, name: string): Promise<string> {
  const base = slugify(name);
  const taken = new Set(
    (
      await tx
        .select({ slug: events.slug })
        .from(events)
        .where(or(eq(events.slug, base), like(events.slug, `${base}-%`)))
    ).map((r) => r.slug),
  );
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

const eventRow = (d: AdminEventData) => ({
  name: d.name,
  startsAt: d.startsAt,
  endsAt: d.endsAt,
  venueName: d.venueName,
  address: d.address,
  mapUrl: d.mapUrl,
  lat: d.lat,
  lng: d.lng,
  description: d.description,
});

function revalidate(id?: string) {
  revalidatePath("/admin/wydarzenia");
  if (id) revalidatePath(`/admin/wydarzenia/${id}`);
  // Invitation pages list the events and their answers.
  revalidatePath("/admin/zaproszenia", "layout");
}

export async function createEvent(input: unknown): Promise<SaveEventResult> {
  await requireAdmin();
  const parsed = createEventSchema.safeParse(input);
  if (!parsed.success) {
    // Field paths are reported relative to the event form.
    const fields = Object.fromEntries(
      Object.entries(fieldErrors(parsed.error)).map(([k, v]) => [
        k.replace(/^event\./, ""),
        v,
      ]),
    );
    return { ok: false, error: "invalid", fields };
  }
  const { event, inviteAll } = parsed.data;

  const id = await db.transaction(async (tx) => {
    // New events go last among those starting at the same time.
    const [last] = await tx
      .select({ max: sql<number>`coalesce(max(${events.sortOrder}), 0)` })
      .from(events);
    const [created] = await tx
      .insert(events)
      .values({
        slug: await uniqueSlug(tx, event.name),
        ...eventRow(event),
        sortOrder: Number(last?.max ?? 0) + 1,
      })
      .returning({ id: events.id });
    if (!created) throw new Error("insert failed");
    if (inviteAll) {
      const all = await tx.select({ id: invitations.id }).from(invitations);
      if (all.length > 0) {
        await tx
          .insert(invitationEvents)
          .values(
            all.map((i) => ({ invitationId: i.id, eventId: created.id })),
          );
      }
    }
    return created.id;
  });

  revalidate();
  return { ok: true, id };
}

export async function updateEvent(
  rawId: unknown,
  input: unknown,
): Promise<SaveEventResult> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false, error: "notFound" };
  const parsed = adminEventSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid", fields: fieldErrors(parsed.error) };
  }
  const found = await db.transaction(async (tx) => {
    const before = await tx.query.events.findFirst({
      columns: { startsAt: true },
      where: eq(events.id, id.data),
    });
    if (!before) return false;
    // The slug stays as created: it is an identifier, not a display name.
    await tx
      .update(events)
      .set({ ...eventRow(parsed.data), updatedAt: new Date() })
      .where(eq(events.id, id.data));
    // Day-plan steps are absolute instants: moving the event carries them.
    const deltaMs = parsed.data.startsAt.getTime() - before.startsAt.getTime();
    if (deltaMs !== 0) {
      await tx
        .update(scheduleItems)
        .set({
          startsAt: sql`${scheduleItems.startsAt} + make_interval(secs => ${deltaMs / 1000}::double precision)`,
          updatedAt: new Date(),
        })
        .where(eq(scheduleItems.eventId, id.data));
    }
    return true;
  });
  if (!found) return { ok: false, error: "notFound" };
  revalidate(id.data);
  revalidatePath("/admin/plan");
  revalidatePath("/plan");
  return { ok: true, id: id.data };
}

/** Deletes the event; invitations, answers and schedule items to it cascade. */
export async function deleteEvent(rawId: unknown): Promise<{ ok: boolean }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const deleted = await db
    .delete(events)
    .where(eq(events.id, id.data))
    .returning({ id: events.id });
  revalidate();
  return { ok: deleted.length > 0 };
}

/**
 * Replaces the set of invitations invited to an event. Households no longer
 * invited lose their answers to it (as when the event is unticked on the
 * invitation itself).
 */
export async function setEventInvitations(
  rawId: unknown,
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: "invalid" | "notFound" }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  const parsed = eventInvitationsSchema.safeParse(input);
  if (!id.success) return { ok: false, error: "notFound" };
  if (!parsed.success) return { ok: false, error: "invalid" };
  const eventId = id.data;
  const wanted = [...new Set(parsed.data.invitationIds)];

  const result = await db.transaction(async (tx) => {
    const event = await tx.query.events.findFirst({
      columns: { id: true },
      where: eq(events.id, eventId),
    });
    if (!event) return "notFound" as const;
    if (wanted.length > 0) {
      const found = await tx
        .select({ id: invitations.id })
        .from(invitations)
        .where(inArray(invitations.id, wanted));
      if (found.length !== wanted.length) return "invalid" as const;
    }

    await tx
      .delete(invitationEvents)
      .where(
        and(
          eq(invitationEvents.eventId, eventId),
          wanted.length > 0
            ? notInArray(invitationEvents.invitationId, wanted)
            : undefined,
        ),
      );
    if (wanted.length > 0) {
      await tx
        .insert(invitationEvents)
        .values(wanted.map((invitationId) => ({ invitationId, eventId })))
        .onConflictDoNothing();
    }
    await tx.delete(rsvpResponses).where(
      and(
        eq(rsvpResponses.eventId, eventId),
        inArray(
          rsvpResponses.guestId,
          tx
            .select({ id: guests.id })
            .from(guests)
            .where(
              wanted.length > 0
                ? notInArray(guests.invitationId, wanted)
                : undefined,
            ),
        ),
      ),
    );
    return "ok" as const;
  });

  if (result !== "ok") return { ok: false, error: result };
  revalidate(eventId);
  return { ok: true };
}
