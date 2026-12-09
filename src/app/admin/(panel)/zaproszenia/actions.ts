"use server";

import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  accommodations,
  events,
  guestPreferences,
  guests,
  invitationEvents,
  invitationGroups,
  invitationLogistics,
  invitations,
  rsvpResponses,
} from "@/db/schema";
import {
  nightsWindow,
  parseNights,
  serializeNights,
} from "@/lib/accommodation-nights";
import { requireAdmin } from "@/lib/auth/session";
import { pruneSubgroups } from "@/lib/admin/subgroups";
import { generateInvitationCode } from "@/lib/tokens";
import {
  adminAnswerSchema,
  adminInvitationSchema,
  fieldErrors,
  type AdminInvitationData,
} from "@/lib/validation/invitation-admin";

export type SaveInvitationResult =
  /** guestIds: saved ids in form order, so the form can keep editing. */
  | { ok: true; id: string; guestIds: string[] }
  | { ok: false; error: "invalid"; fields: Record<string, string> }
  | { ok: false; error: "notFound" };

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const idSchema = z.uuid();

/** A fresh 6-char code not used by any invitation (2 admins: no real race). */
async function uniqueCode(tx: Tx): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const code = generateInvitationCode();
    const taken = await tx.query.invitations.findFirst({
      columns: { id: true },
      where: eq(invitations.token, code),
    });
    if (!taken) return code;
  }
  throw new Error("Could not generate a unique invitation code");
}

async function parse(input: unknown) {
  const parsed = adminInvitationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: {
        ok: false,
        error: "invalid",
        fields: fieldErrors(parsed.error),
      } as const,
    };
  }
  const data = parsed.data;
  const eventIds = [...new Set(data.eventIds)];
  let found: { startsAt: Date }[] = [];
  if (eventIds.length > 0) {
    found = await db
      .select({ startsAt: events.startsAt })
      .from(events)
      .where(inArray(events.id, eventIds));
    if (found.length !== eventIds.length) {
      return {
        error: {
          ok: false,
          error: "invalid",
          fields: { eventIds: "Nieznane wydarzenie" },
        } as const,
      };
    }
  }
  if (data.accommodationId) {
    const hotel = await db.query.accommodations.findFirst({
      columns: { id: true },
      where: eq(accommodations.id, data.accommodationId),
    });
    if (!hotel) {
      return {
        error: {
          ok: false,
          error: "invalid",
          fields: { accommodationId: "Nieznany nocleg" },
        } as const,
      };
    }
  }
  if (data.groupId) {
    const group = await db.query.invitationGroups.findFirst({
      columns: { id: true },
      where: eq(invitationGroups.id, data.groupId),
    });
    if (!group) {
      return {
        error: {
          ok: false,
          error: "invalid",
          fields: { groupId: "Nieznana grupa" },
        } as const,
      };
    }
  }
  // Preset nights are kept only inside the invited events' window.
  const allowed = nightsWindow(found.map((e) => e.startsAt));
  const defaultAccommodationNights = data.defaultNeedsAccommodation
    ? serializeNights(
        data.defaultAccommodationNights.filter((d) => allowed.includes(d)),
      ) || null
    : null;
  return { data: { ...data, eventIds, defaultAccommodationNights } };
}

const invitationRow = (
  d: Omit<AdminInvitationData, "defaultAccommodationNights"> & {
    defaultAccommodationNights: string | null;
  },
) => ({
  displayName: d.displayName,
  salutation: d.salutation,
  maxGuests: d.maxGuests,
  allowPlusOne: d.allowPlusOne,
  showDiet: d.showDiet,
  showAccommodation: d.showAccommodation,
  showNotes: d.showNotes,
  accommodationId: d.accommodationId,
  defaultNeedsAccommodation: d.defaultNeedsAccommodation,
  defaultAccommodationNights: d.defaultAccommodationNights,
  notesAdmin: d.notesAdmin,
  groupId: d.groupId,
});

const guestRow = (g: AdminInvitationData["guests"][number], i: number) => ({
  firstName: g.firstName,
  lastName: g.lastName,
  isChild: g.isChild,
  childAge: g.childAge,
  email: g.email,
  phoneE164: g.phone,
  sortOrder: i,
});

function revalidate(id?: string) {
  revalidatePath("/admin/zaproszenia");
  if (id) revalidatePath(`/admin/zaproszenia/${id}`);
}

export async function createInvitation(
  input: unknown,
): Promise<SaveInvitationResult> {
  await requireAdmin();
  const parsed = await parse(input);
  if (parsed.error) return parsed.error;
  const data = parsed.data;

  const id = await db.transaction(async (tx) => {
    const [inv] = await tx
      .insert(invitations)
      .values({ token: await uniqueCode(tx), ...invitationRow(data) })
      .returning({ id: invitations.id });
    if (!inv) throw new Error("insert failed");
    const inserted = await tx
      .insert(guests)
      .values(
        data.guests.map((g, i) => ({
          invitationId: inv.id,
          ...guestRow(g, i),
        })),
      )
      .returning({ id: guests.id });
    if (data.eventIds.length > 0) {
      await tx
        .insert(invitationEvents)
        .values(
          data.eventIds.map((eventId) => ({ invitationId: inv.id, eventId })),
        );
    }
    return { id: inv.id, guestIds: inserted.map((g) => g.id) };
  });

  revalidate();
  return { ok: true, ...id };
}

export async function updateInvitation(
  rawId: unknown,
  input: unknown,
): Promise<SaveInvitationResult> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false, error: "notFound" };
  const parsed = await parse(input);
  if (parsed.error) return parsed.error;
  const data = parsed.data;
  const invitationId = id.data;

  const existing = await db.query.invitations.findFirst({
    columns: { id: true, groupId: true },
    where: eq(invitations.id, invitationId),
    with: {
      guests: { columns: { id: true, email: true, phoneE164: true } },
    },
  });
  if (!existing) return { ok: false, error: "notFound" };

  // Ownership: every submitted guest id must belong to this invitation.
  const current = new Map(existing.guests.map((g) => [g.id, g]));
  const fields: Record<string, string> = {};
  data.guests.forEach((g, i) => {
    if (g.id && !current.has(g.id)) fields[`guests.${i}`] = "Nieznany gość";
  });
  if (Object.keys(fields).length > 0)
    return { ok: false, error: "invalid", fields };

  const keptIds = data.guests.flatMap((g) => (g.id ? [g.id] : []));
  const now = new Date();

  const guestIds = await db.transaction(async (tx) => {
    const ids: string[] = [];
    await tx
      .update(invitations)
      .set({
        ...invitationRow(data),
        // Subgroup and tile order only make sense inside one group.
        ...(existing.groupId !== data.groupId && {
          subgroupId: null,
          boardOrder: null,
        }),
      })
      .where(eq(invitations.id, invitationId));
    if (existing.groupId !== data.groupId) await pruneSubgroups(tx);

    // Guests removed from the list (cascades to their RSVPs and preferences).
    await tx
      .delete(guests)
      .where(
        and(
          eq(guests.invitationId, invitationId),
          keptIds.length > 0 ? notInArray(guests.id, keptIds) : undefined,
        ),
      );

    for (const [i, g] of data.guests.entries()) {
      const row = guestRow(g, i);
      const prev = g.id ? current.get(g.id) : undefined;
      if (g.id && prev) {
        // Consent was given for a specific address/number: changing or
        // clearing it withdraws the opt-in (RODO).
        await tx
          .update(guests)
          .set({
            ...row,
            ...(prev.email !== row.email && { emailOptIn: false }),
            ...(prev.phoneE164 !== row.phoneE164 && {
              smsOptIn: false,
              smsOptInAt: null,
            }),
            updatedAt: now,
          })
          .where(eq(guests.id, g.id));
        ids.push(g.id);
      } else {
        const [created] = await tx
          .insert(guests)
          .values({ invitationId, ...row })
          .returning({ id: guests.id });
        if (!created) throw new Error("insert failed");
        ids.push(created.id);
      }
    }

    // Invited events: replace the set and drop answers to events no longer invited.
    await tx
      .delete(invitationEvents)
      .where(eq(invitationEvents.invitationId, invitationId));
    if (data.eventIds.length > 0) {
      await tx
        .insert(invitationEvents)
        .values(data.eventIds.map((eventId) => ({ invitationId, eventId })));
    }
    await tx
      .delete(rsvpResponses)
      .where(
        and(
          inArray(
            rsvpResponses.guestId,
            tx
              .select({ id: guests.id })
              .from(guests)
              .where(eq(guests.invitationId, invitationId)),
          ),
          data.eventIds.length > 0
            ? notInArray(rsvpResponses.eventId, data.eventIds)
            : undefined,
        ),
      );
    return ids;
  });

  revalidate(invitationId);
  return { ok: true, id: invitationId, guestIds };
}

export async function deleteInvitation(
  rawId: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const deleted = await db
    .delete(invitations)
    .where(eq(invitations.id, id.data))
    .returning({ id: invitations.id });
  await pruneSubgroups();
  revalidate();
  return { ok: deleted.length > 0 };
}

/**
 * New code for a lost/leaked invitation. Bumping session_version revokes every
 * guest cookie issued for the old code; the printed QR stops working.
 */
export async function regenerateInvitationCode(
  rawId: unknown,
): Promise<{ ok: true; token: string } | { ok: false }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const token = await db.transaction(async (tx) => {
    const code = await uniqueCode(tx);
    const updated = await tx
      .update(invitations)
      .set({
        token: code,
        sessionVersion: sql`${invitations.sessionVersion} + 1`,
      })
      .where(eq(invitations.id, id.data))
      .returning({ id: invitations.id });
    return updated.length > 0 ? code : null;
  });
  if (!token) return { ok: false };
  revalidate(id.data);
  return { ok: true, token };
}

/**
 * Back to "not opened": drops the household's answers, preferences,
 * logistics and self-added companion, and clears the submitted/opened
 * markers. The code and session version stay, so guests keep access.
 */
export async function resetInvitation(
  rawId: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false };
  const invitationId = id.data;

  const ok = await db.transaction(async (tx) => {
    const updated = await tx
      .update(invitations)
      .set({ rsvpSubmittedAt: null, lastOpenedAt: null, openCount: 0 })
      .where(eq(invitations.id, invitationId))
      .returning({ id: invitations.id });
    if (updated.length === 0) return false;

    // The companion row cascades to its answers and preferences.
    await tx
      .delete(guests)
      .where(
        and(eq(guests.invitationId, invitationId), eq(guests.isPlusOne, true)),
      );
    const householdIds = tx
      .select({ id: guests.id })
      .from(guests)
      .where(eq(guests.invitationId, invitationId));
    await tx
      .delete(rsvpResponses)
      .where(inArray(rsvpResponses.guestId, householdIds));
    await tx
      .delete(guestPreferences)
      .where(inArray(guestPreferences.guestId, householdIds));
    await tx
      .delete(invitationLogistics)
      .where(eq(invitationLogistics.invitationId, invitationId));
    return true;
  });

  if (ok) revalidate(invitationId);
  return { ok };
}

/**
 * One change on the "Odpowiedzi" tab: the couple fills in or corrects what the
 * household would answer itself. It writes the same rows as `saveRsvp`, so the
 * guests see it on their invitation. The deadline doesn't apply and no
 * confirmation is sent.
 */
export async function saveAnswer(
  rawId: unknown,
  input: unknown,
): Promise<{ ok: boolean }> {
  await requireAdmin();
  const id = idSchema.safeParse(rawId);
  const parsed = adminAnswerSchema.safeParse(input);
  if (!id.success || !parsed.success) return { ok: false };
  const invitationId = id.data;
  const change = parsed.data;
  const now = new Date();

  const ok = await db.transaction(async (tx) => {
    // Serializes changes to one household.
    await tx
      .select({ id: invitations.id })
      .from(invitations)
      .where(eq(invitations.id, invitationId))
      .for("update");
    const inv = await tx.query.invitations.findFirst({
      columns: {
        allowPlusOne: true,
        defaultNeedsAccommodation: true,
        defaultAccommodationNights: true,
        rsvpSubmittedAt: true,
      },
      where: eq(invitations.id, invitationId),
      with: {
        guests: {
          columns: { id: true, isPlusOne: true },
          with: { rsvps: { columns: { eventId: true, status: true } } },
        },
        events: {
          columns: { eventId: true },
          with: { event: { columns: { startsAt: true } } },
        },
        logistics: true,
      },
    });
    if (!inv) return false;
    const eventIds = inv.events.map((e) => e.eventId);
    const companion = inv.guests.find((g) => g.isPlusOne);

    switch (change.type) {
      case "presence":
      case "presenceAll": {
        const guestIds =
          change.type === "presence"
            ? inv.guests.map((g) => g.id).filter((g) => g === change.guestId)
            : inv.guests.map((g) => g.id);
        const targets =
          change.type === "presence"
            ? eventIds.filter((e) => e === change.eventId)
            : eventIds;
        if (guestIds.length === 0 || targets.length === 0) return false;

        if (change.status === "pending") {
          await tx
            .delete(rsvpResponses)
            .where(
              and(
                inArray(rsvpResponses.guestId, guestIds),
                inArray(rsvpResponses.eventId, targets),
              ),
            );
        } else {
          const { status } = change;
          await tx
            .insert(rsvpResponses)
            .values(
              guestIds.flatMap((guestId) =>
                targets.map((eventId) => ({ guestId, eventId, status })),
              ),
            )
            .onConflictDoUpdate({
              target: [rsvpResponses.guestId, rsvpResponses.eventId],
              set: { status, updatedAt: now },
            });
        }

        // The household has answered once all its own guests have, for every
        // event. Taking an answer back reopens it; filling one in never does.
        const household = inv.guests.filter((g) => !g.isPlusOne);
        const complete = household.every((g) =>
          eventIds.every((e) =>
            guestIds.includes(g.id) && targets.includes(e)
              ? change.status !== "pending"
              : g.rsvps.some((r) => r.eventId === e && r.status !== "pending"),
          ),
        );
        if (complete && !inv.rsvpSubmittedAt) {
          await tx
            .update(invitations)
            .set({ rsvpSubmittedAt: now })
            .where(eq(invitations.id, invitationId));
        } else if (!complete && change.status === "pending") {
          await tx
            .update(invitations)
            .set({ rsvpSubmittedAt: null })
            .where(eq(invitations.id, invitationId));
        }
        return true;
      }

      case "guest": {
        if (!inv.guests.some((g) => g.id === change.guestId)) return false;
        await tx
          .insert(guestPreferences)
          .values({ guestId: change.guestId, ...change.patch })
          .onConflictDoUpdate({
            target: guestPreferences.guestId,
            set: { ...change.patch, updatedAt: now },
          });
        return true;
      }

      case "logistics": {
        const { nights, ...patch } = change.patch;
        const stored = inv.logistics;
        const allowed = nightsWindow(inv.events.map((e) => e.event.startsAt));
        // No answer yet: start from the couple's preset, as the guests would.
        const row = {
          needsAccommodation:
            stored?.needsAccommodation ?? inv.defaultNeedsAccommodation,
          accommodationNights: stored
            ? stored.accommodationNights
            : inv.defaultAccommodationNights,
          transport: stored?.transport ?? null,
          rideSeatsOffered: stored?.rideSeatsOffered ?? null,
          notes: stored?.notes ?? null,
          ...patch,
        };
        if (nights) {
          row.accommodationNights =
            serializeNights(
              parseNights(nights.join(",")).filter((d) => allowed.includes(d)),
            ) || null;
        }
        if (!row.needsAccommodation) row.accommodationNights = null;
        if (row.transport !== "offer_ride") row.rideSeatsOffered = null;
        // A note the couple writes themselves isn't a question waiting for them.
        const noteTracking =
          patch.notes && !stored?.notes?.trim()
            ? { notesUpdatedAt: now, notesHandledAt: now }
            : {};
        await tx
          .insert(invitationLogistics)
          .values({ invitationId, ...row, ...noteTracking })
          .onConflictDoUpdate({
            target: invitationLogistics.invitationId,
            set: { ...row, ...noteTracking, updatedAt: now },
          });
        return true;
      }

      case "addPlusOne": {
        if (!inv.allowPlusOne || companion) return false;
        const [created] = await tx
          .insert(guests)
          .values({
            invitationId,
            firstName: change.firstName,
            lastName: change.lastName,
            isPlusOne: true,
            sortOrder: 100,
          })
          .returning({ id: guests.id });
        if (!created) throw new Error("insert failed");
        // Comes to whatever the household comes to; if it isn't coming (or
        // hasn't said), the companion starts unanswered.
        const attended = new Set(
          inv.guests.flatMap((g) =>
            g.rsvps
              .filter((r) => r.status === "attending")
              .map((r) => r.eventId),
          ),
        );
        const answered = eventIds.some((e) => attended.has(e));
        if (answered) {
          await tx.insert(rsvpResponses).values(
            eventIds.map((eventId) => ({
              guestId: created.id,
              eventId,
              status: attended.has(eventId)
                ? ("attending" as const)
                : ("declined" as const),
            })),
          );
        }
        return true;
      }

      case "removePlusOne": {
        if (!companion) return false;
        // Cascades to the companion's answers and preferences.
        await tx.delete(guests).where(eq(guests.id, companion.id));
        return true;
      }
    }
  });

  if (ok) revalidate(invitationId);
  return { ok };
}
