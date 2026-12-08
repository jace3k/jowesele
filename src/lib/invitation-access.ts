import "server-only";
import { eq, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { invitations } from "@/db/schema";
import { readGuestSession, setGuestSession } from "@/lib/guest-session";
import { consume, isLimited } from "@/lib/rate-limit";
import { isWellFormedToken, normalizeInvitationCode } from "@/lib/tokens";

export type OpenResult = "ok" | "invalid" | "limited";

/**
 * Shared entry for the QR link (/g/[token]) and the code typed in the hero:
 * rate-limits per client IP, looks the token up, sets the guest cookie and
 * records the visit.
 */
export async function openInvitationByToken(
  rawToken: string,
  ip: string,
): Promise<OpenResult> {
  const token = normalizeInvitationCode(rawToken);
  // Only failures count: guests at the venue share one IP.
  if (!(await isLimited("tokenLookup", ip)).ok) return "limited";
  const invitation = isWellFormedToken(token)
    ? await db.query.invitations.findFirst({
        columns: { id: true, sessionVersion: true },
        where: eq(invitations.token, token),
      })
    : undefined;
  if (!invitation) {
    await consume("tokenLookup", ip);
    return "invalid";
  }

  await setGuestSession("invitation", invitation.id, invitation.sessionVersion);
  await db
    .update(invitations)
    .set({
      lastOpenedAt: new Date(),
      openCount: sql`${invitations.openCount} + 1`,
    })
    .where(eq(invitations.id, invitation.id));
  return "ok";
}

/**
 * The invitation of the current guest cookie with everything the invitation
 * page needs, or null when there is no valid invitation session (no cookie,
 * table session, unknown invitation or a revoked session version).
 * Cached per request.
 */
export const getCurrentInvitation = cache(async () => {
  const session = await readGuestSession();
  if (session?.kind !== "invitation") return null;

  const invitation = await db.query.invitations.findFirst({
    where: eq(invitations.id, session.sub),
    columns: {
      id: true,
      sessionVersion: true,
      displayName: true,
      salutation: true,
      allowPlusOne: true,
      showDiet: true,
      showAccommodation: true,
      showNotes: true,
      defaultNeedsAccommodation: true,
      defaultAccommodationNights: true,
      rsvpSubmittedAt: true,
      accommodationId: true,
    },
    with: {
      guests: {
        orderBy: (g, { asc }) => [asc(g.sortOrder), asc(g.createdAt)],
        columns: {
          id: true,
          firstName: true,
          lastName: true,
          isChild: true,
          isPlusOne: true,
          email: true,
          phoneE164: true,
          emailOptIn: true,
          smsOptIn: true,
          smsOptInAt: true,
        },
        with: {
          preferences: {
            columns: { diet: true, allergies: true, needsHighChair: true },
          },
          rsvps: { columns: { eventId: true, status: true } },
        },
      },
      events: {
        with: {
          event: {
            columns: {
              id: true,
              name: true,
              startsAt: true,
              venueName: true,
              address: true,
            },
          },
        },
      },
      accommodation: { columns: { name: true, address: true } },
      logistics: {
        columns: {
          needsAccommodation: true,
          accommodationNights: true,
          transport: true,
          rideSeatsOffered: true,
          notes: true,
        },
      },
    },
  });
  if (!invitation || invitation.sessionVersion !== session.ver) return null;

  const events = invitation.events
    .map((ie) => ie.event)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  return { ...invitation, events };
});

export type CurrentInvitation = NonNullable<
  Awaited<ReturnType<typeof getCurrentInvitation>>
>;
