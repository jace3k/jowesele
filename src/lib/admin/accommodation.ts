import "server-only";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { accommodations, events } from "@/db/schema";
import { nightsWindow, parseNights } from "@/lib/accommodation-nights";
import { guestStatus } from "@/lib/admin/invitations";

/** Why a household needs a look on the assignment list. */
export type HouseholdIssue =
  | "unassigned" // needs a bed, no place yet
  | "notNeeded" // has a place, but answered that it needs none
  | "declined" // has a place, but nobody is coming
  | "noNights"; // needs a bed, but no night is picked

export type AdminHousehold = {
  id: string;
  displayName: string;
  guestNames: string[];
  /** People who would sleep there: attending, or not declined before the RSVP. */
  people: number;
  needs: boolean;
  nights: string[];
  /** "answer": the guests saved their own; "preset": the couple's default. */
  source: "answer" | "preset";
  rsvpSubmitted: boolean;
  declined: boolean;
  accommodationId: string | null;
  issues: HouseholdIssue[];
};

export type AdminPlace = {
  id: string;
  name: string;
  address: string | null;
  distanceKm: number | null;
  url: string | null;
  phone: string | null;
  discountCode: string | null;
  notes: string | null;
  capacity: number | null;
  /** Households assigned here (any answer). */
  households: number;
};

export type NightRow = {
  night: string;
  /** People needing a bed this night (assigned or not). */
  people: number;
  households: number;
  /** People of households assigned to each place, by place id. */
  byPlace: Record<string, number>;
  unassigned: number;
};

export type AdminAccommodation = {
  places: AdminPlace[];
  households: AdminHousehold[];
  nights: NightRow[];
  totals: {
    householdsNeeding: number;
    peopleNeeding: number;
    unassigned: number;
    presetOnly: number;
  };
};

/** Everything the Noclegi admin page shows (the guest list is small). */
export async function getAdminAccommodation(): Promise<AdminAccommodation> {
  const [placeRows, eventRows, invitationRows] = await Promise.all([
    db
      .select()
      .from(accommodations)
      .orderBy(asc(accommodations.sortOrder), asc(accommodations.name)),
    db.select({ startsAt: events.startsAt }).from(events),
    db.query.invitations.findMany({
      columns: {
        id: true,
        displayName: true,
        accommodationId: true,
        defaultNeedsAccommodation: true,
        defaultAccommodationNights: true,
        rsvpSubmittedAt: true,
      },
      orderBy: (i, { asc }) => [asc(i.displayName)],
      with: {
        guests: {
          orderBy: (g, { asc }) => [asc(g.sortOrder), asc(g.createdAt)],
          columns: { firstName: true, lastName: true },
          with: { rsvps: { columns: { status: true } } },
        },
        logistics: {
          columns: { needsAccommodation: true, accommodationNights: true },
        },
      },
    }),
  ]);

  const households: AdminHousehold[] = invitationRows.map((inv) => {
    const statuses = inv.guests.map((g) => guestStatus(g.rsvps));
    const attending = statuses.filter((s) => s === "attending").length;
    const notDeclined = statuses.filter((s) => s !== "declined").length;
    const rsvpSubmitted = inv.rsvpSubmittedAt !== null;
    const declined = rsvpSubmitted ? attending === 0 : notDeclined === 0;
    const source = inv.logistics ? "answer" : "preset";
    const needs = inv.logistics
      ? inv.logistics.needsAccommodation
      : inv.defaultNeedsAccommodation;
    const nights = needs
      ? parseNights(
          inv.logistics
            ? inv.logistics.accommodationNights
            : inv.defaultAccommodationNights,
        )
      : [];

    const issues: HouseholdIssue[] = [];
    if (inv.accommodationId && declined) issues.push("declined");
    else if (inv.accommodationId && !needs) issues.push("notNeeded");
    if (needs && !declined) {
      if (!inv.accommodationId) issues.push("unassigned");
      if (nights.length === 0) issues.push("noNights");
    }

    return {
      id: inv.id,
      displayName: inv.displayName,
      guestNames: inv.guests.map((g) =>
        [g.firstName, g.lastName].filter(Boolean).join(" "),
      ),
      people: rsvpSubmitted ? attending : notDeclined,
      needs,
      nights,
      source,
      rsvpSubmitted,
      declined,
      accommodationId: inv.accommodationId,
      issues,
    };
  });

  const needing = households.filter((h) => h.needs && !h.declined);

  // Every night guests may pick, plus any picked night outside that window.
  const nightSet = new Set(nightsWindow(eventRows.map((e) => e.startsAt)));
  for (const h of needing) for (const n of h.nights) nightSet.add(n);
  const nights: NightRow[] = [...nightSet].sort().map((night) => {
    const row: NightRow = {
      night,
      people: 0,
      households: 0,
      byPlace: {},
      unassigned: 0,
    };
    for (const h of needing) {
      if (!h.nights.includes(night)) continue;
      row.people += h.people;
      row.households += 1;
      if (h.accommodationId)
        row.byPlace[h.accommodationId] =
          (row.byPlace[h.accommodationId] ?? 0) + h.people;
      else row.unassigned += h.people;
    }
    return row;
  });

  const places: AdminPlace[] = placeRows.map((p) => ({
    id: p.id,
    name: p.name,
    address: p.address,
    distanceKm: p.distanceKm,
    url: p.url,
    phone: p.phone,
    discountCode: p.discountCode,
    notes: p.notes,
    capacity: p.capacity,
    households: households.filter((h) => h.accommodationId === p.id).length,
  }));

  return {
    places,
    households,
    nights,
    totals: {
      householdsNeeding: needing.length,
      peopleNeeding: needing.reduce((sum, h) => sum + h.people, 0),
      unassigned: needing.filter((h) => !h.accommodationId).length,
      presetOnly: needing.filter((h) => h.source === "preset").length,
    },
  };
}
