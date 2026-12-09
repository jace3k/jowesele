"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  guestPreferences,
  guests as guestsTable,
  invitationLogistics,
  invitations,
  rsvpResponses,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { enqueue } from "@/jobs/boss";
import { RSVP_CONFIRMATION_DELAY_S } from "@/jobs/definitions";
import {
  getCurrentInvitation,
  openInvitationByToken,
} from "@/lib/invitation-access";
import {
  nightsWindow,
  parseNights,
  serializeNights,
} from "@/lib/accommodation-nights";
import { clearGuestSession } from "@/lib/guest-session";
import { clientIp, consume } from "@/lib/rate-limit";
import { isRsvpOpen } from "@/lib/rsvp-deadline";
import { invitationCodeSchema } from "@/lib/validation/invitation-code";
import {
  contactsSubmissionSchema,
  rsvpSubmissionSchema,
} from "@/lib/validation/rsvp";

export type OpenInvitationState = { error: "invalid" | "limited" } | null;

/**
 * Code typed in the hero dialog: same lookup, rate limit and cookie as the QR
 * link; on success goes straight to the invitation page.
 */
export async function openInvitation(
  _prev: OpenInvitationState,
  formData: FormData,
): Promise<OpenInvitationState> {
  const parsed = invitationCodeSchema.safeParse(formData.get("code") ?? "");
  if (!parsed.success) return { error: "invalid" };

  const result = await openInvitationByToken(
    parsed.data,
    clientIp(await headers()),
  );
  if (result !== "ok") return { error: result };
  redirect("/zaproszenie");
}

/**
 * "Open another invitation" on the invitation page: forgets this device's
 * invitation and goes home with the code dialog open. Nothing is revoked
 * server-side; the same QR or code opens it again.
 */
export async function leaveInvitation(): Promise<void> {
  await clearGuestSession();
  redirect("/?kod=nowe");
}

export type SaveRsvpResult =
  | { ok: true; savedAt: string }
  | { ok: false; error: "session" | "closed" | "invalid" | "limited" };

/**
 * Saves the invitation page answer: per-guest answers for each invited event,
 * per-guest preferences, household logistics and the optional companion.
 * Every guest and event must belong to the session's invitation. The
 * companion (a guest row with is_plus_one) is created, renamed or deleted
 * here; it attends the events its household attends.
 */
export async function saveRsvp(input: unknown): Promise<SaveRsvpResult> {
  const invitation = await getCurrentInvitation();
  if (!invitation) return { ok: false, error: "session" };

  const settings = await db.query.settings.findFirst({
    columns: { rsvpDeadline: true },
  });
  if (!isRsvpOpen(settings?.rsvpDeadline ?? null, new Date())) {
    return { ok: false, error: "closed" };
  }
  if (!(await consume("rsvpSubmit", invitation.id)).ok) {
    return { ok: false, error: "limited" };
  }

  const parsed = rsvpSubmissionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const data = parsed.data;

  // Ownership: exactly this invitation's own guests (the companion is sent
  // separately), each answering every invited event (no foreign or missing
  // ids).
  const guestIds = new Set(
    invitation.guests.filter((g) => !g.isPlusOne).map((g) => g.id),
  );
  const existingPlusOne = invitation.guests.find((g) => g.isPlusOne) ?? null;
  const eventIds = new Set(invitation.events.map((e) => e.id));
  const seen = new Set<string>();
  for (const g of data.guests) {
    if (!guestIds.has(g.guestId) || seen.has(g.guestId)) {
      return { ok: false, error: "invalid" };
    }
    seen.add(g.guestId);
    const answered = new Set(g.events.map((e) => e.eventId));
    if (
      answered.size !== eventIds.size ||
      g.events.length !== eventIds.size ||
      [...answered].some((id) => !eventIds.has(id))
    ) {
      return { ok: false, error: "invalid" };
    }
  }
  if (seen.size !== guestIds.size) return { ok: false, error: "invalid" };

  const attendedEventIds = new Set(
    data.guests.flatMap((g) =>
      g.events.filter((e) => e.status === "attending").map((e) => e.eventId),
    ),
  );
  // Nobody comes → no companion either.
  const plusOne = attendedEventIds.size > 0 ? (data.plusOne ?? null) : null;
  if (plusOne && !invitation.allowPlusOne) {
    return { ok: false, error: "invalid" };
  }
  // The companion's own answers, if sent, must cover exactly the invited events.
  const plusOneStatus = new Map<string, "attending" | "declined">();
  if (plusOne?.events) {
    const ids = plusOne.events.map((e) => e.eventId);
    if (
      ids.length !== eventIds.size ||
      new Set(ids).size !== ids.length ||
      ids.some((id) => !eventIds.has(id))
    ) {
      return { ok: false, error: "invalid" };
    }
    for (const e of plusOne.events) plusOneStatus.set(e.eventId, e.status);
  }

  const now = new Date();
  const { logistics } = data;
  await db.transaction(async (tx) => {
    for (const g of data.guests) {
      for (const e of g.events) {
        await tx
          .insert(rsvpResponses)
          .values({ guestId: g.guestId, eventId: e.eventId, status: e.status })
          .onConflictDoUpdate({
            target: [rsvpResponses.guestId, rsvpResponses.eventId],
            set: { status: e.status, updatedAt: now },
          });
      }
      const existing = invitation.guests.find((x) => x.id === g.guestId);
      const prefs = {
        // A disabled preference is never written: the stored value stays.
        diet: invitation.showDiet
          ? g.diet
          : (existing?.preferences?.diet ?? "standard"),
        allergies: g.allergies ?? null,
        needsHighChair: g.needsHighChair,
      };
      await tx
        .insert(guestPreferences)
        .values({ guestId: g.guestId, ...prefs })
        .onConflictDoUpdate({
          target: guestPreferences.guestId,
          set: { ...prefs, updatedAt: now },
        });
    }

    if (!plusOne && existingPlusOne) {
      // Cascades to the companion's answers and preferences.
      await tx
        .delete(guestsTable)
        .where(eq(guestsTable.id, existingPlusOne.id));
    }
    if (plusOne) {
      const name = { firstName: plusOne.firstName, lastName: plusOne.lastName };
      let plusOneId = existingPlusOne?.id;
      if (plusOneId) {
        await tx
          .update(guestsTable)
          .set({ ...name, updatedAt: now })
          .where(eq(guestsTable.id, plusOneId));
      } else {
        const [row] = await tx
          .insert(guestsTable)
          .values({
            invitationId: invitation.id,
            ...name,
            isPlusOne: true,
            sortOrder: 100,
          })
          .returning({ id: guestsTable.id });
        plusOneId = row!.id;
      }
      const plusOneDiet = invitation.showDiet
        ? plusOne.diet
        : (existingPlusOne?.preferences?.diet ?? "standard");
      for (const e of invitation.events) {
        const status =
          plusOneStatus.get(e.id) ??
          (attendedEventIds.has(e.id) ? "attending" : "declined");
        await tx
          .insert(rsvpResponses)
          .values({ guestId: plusOneId, eventId: e.id, status })
          .onConflictDoUpdate({
            target: [rsvpResponses.guestId, rsvpResponses.eventId],
            set: { status, updatedAt: now },
          });
      }
      await tx
        .insert(guestPreferences)
        .values({ guestId: plusOneId, diet: plusOneDiet })
        .onConflictDoUpdate({
          target: guestPreferences.guestId,
          set: { diet: plusOneDiet, updatedAt: now },
        });
    }

    const allowedNights = nightsWindow(
      invitation.events.map((e) => e.startsAt),
    );
    const stored = invitation.logistics;
    const logisticsRow = {
      // Disabled hotel question: keep what is stored (or the couple's preset).
      needsAccommodation: invitation.showAccommodation
        ? logistics.needsAccommodation
        : (stored?.needsAccommodation ?? invitation.defaultNeedsAccommodation),
      accommodationNights: !invitation.showAccommodation
        ? (stored?.accommodationNights ??
          invitation.defaultAccommodationNights ??
          null)
        : logistics.needsAccommodation && allowedNights.length > 0
          ? serializeNights(
              parseNights(logistics.accommodationNights).filter((d) =>
                allowedNights.includes(d),
              ),
            ) || null
          : null,
      transport: logistics.transport ?? null,
      rideSeatsOffered:
        logistics.transport === "offer_ride"
          ? (logistics.rideSeatsOffered ?? null)
          : null,
      notes: invitation.showNotes
        ? (logistics.notes ?? null)
        : (stored?.notes ?? null),
    };
    // A changed note gets a fresh date and is back on the couple's list;
    // other autosaves leave both untouched.
    const noteChanged =
      (logisticsRow.notes ?? "").trim() !== (stored?.notes ?? "").trim();
    const noteTracking = noteChanged
      ? { notesUpdatedAt: now, notesHandledAt: null }
      : {};
    await tx
      .insert(invitationLogistics)
      .values({ invitationId: invitation.id, ...logisticsRow, ...noteTracking })
      .onConflictDoUpdate({
        target: invitationLogistics.invitationId,
        set: { ...logisticsRow, ...noteTracking, updatedAt: now },
      });

    await tx
      .update(invitations)
      .set({ rsvpSubmittedAt: now })
      .where(eq(invitations.id, invitation.id));
  });

  // Confirmation for the household's opted-in guests, sent once the
  // autosaves settle (one queued job per invitation). A queue hiccup must
  // not fail the saved answer.
  await enqueue(
    "rsvp.confirmation",
    { invitationId: invitation.id },
    { startAfter: RSVP_CONFIRMATION_DELAY_S, singletonKey: invitation.id },
  ).catch((err: unknown) =>
    console.error("[rsvp] could not queue confirmation", err),
  );

  return { ok: true, savedAt: now.toISOString() };
}

export type SaveContactsResult =
  { ok: true } | { ok: false; error: "session" | "invalid" | "limited" };

/**
 * Contact details and notification consent of the household's adults
 * (children never get a contact form). Independent of the RSVP: works before
 * answering and after the deadline. `sms_opt_in_at` records when SMS consent
 * was given for the current number (RODO).
 */
export async function saveContacts(
  input: unknown,
): Promise<SaveContactsResult> {
  const invitation = await getCurrentInvitation();
  if (!invitation) return { ok: false, error: "session" };
  const settings = await db.query.settings.findFirst({
    columns: { notificationsEnabled: true },
  });
  if (!settings?.notificationsEnabled) return { ok: false, error: "invalid" };
  if (!(await consume("contactSave", invitation.id)).ok) {
    return { ok: false, error: "limited" };
  }

  const parsed = contactsSubmissionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const own = new Map(
    invitation.guests.filter((g) => !g.isChild).map((g) => [g.id, g]),
  );
  const ids = parsed.data.guests.map((g) => g.guestId);
  if (new Set(ids).size !== ids.length || ids.some((id) => !own.has(id))) {
    return { ok: false, error: "invalid" };
  }

  const now = new Date();
  await db.transaction(async (tx) => {
    for (const c of parsed.data.guests) {
      const prev = own.get(c.guestId)!;
      const smsOptInAt = !c.smsOptIn
        ? null
        : prev.smsOptIn && prev.phoneE164 === c.phone
          ? (prev.smsOptInAt ?? now)
          : now;
      await tx
        .update(guestsTable)
        .set({
          email: c.email,
          phoneE164: c.phone,
          emailOptIn: c.emailOptIn,
          smsOptIn: c.smsOptIn,
          smsOptInAt,
          updatedAt: now,
        })
        .where(eq(guestsTable.id, c.guestId));
    }
  });
  return { ok: true };
}
