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
import { nightsWindow, serializeNights } from "@/lib/accommodation-nights";
import { requireAdmin } from "@/lib/auth/session";
import { generateInvitationCode } from "@/lib/tokens";
import {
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
    columns: { id: true },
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
      .set(invitationRow(data))
      .where(eq(invitations.id, invitationId));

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
