import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  accommodations,
  diet,
  events,
  invitationGroups,
  invitationSubgroups,
  invitations,
} from "@/db/schema";
import { foldText } from "@/lib/text";
import { NO_GROUP } from "@/lib/validation/invitation-group";

export { foldText };

/** Where an invitation is in the RSVP funnel. */
export type InvitationStatus =
  "notOpened" | "opened" | "attending" | "declined";
export type GuestStatus = "pending" | "attending" | "declined";
export type Diet = (typeof diet.enumValues)[number];

/** One guest's answers and preferences (for the dashboard's caterer figures). */
export type GuestDetail = {
  name: string;
  firstName: string;
  lastName: string;
  isChild: boolean;
  diet: Diet;
  allergies: string | null;
  needsHighChair: boolean;
  /** Answer per invited event id; an event without a row is unanswered. */
  statusByEvent: Record<string, GuestStatus>;
};

export const statusFilters = [
  "all",
  "awaiting",
  "notOpened",
  "opened",
  "attending",
  "declined",
] as const;
export type StatusFilter = (typeof statusFilters)[number];

export const sortKeys = [
  "name",
  "guests",
  "status",
  "opened",
  "created",
] as const;
export type SortKey = (typeof sortKeys)[number];
export type SortDir = "asc" | "desc";

export const invitationViews = ["groups", "table"] as const;
export type InvitationView = (typeof invitationViews)[number];

export type InvitationQuery = {
  q: string;
  status: StatusFilter;
  event: string | null;
  /** A group id, NO_GROUP, or null for every invitation. */
  group: string | null;
  view: InvitationView;
  sort: SortKey;
  dir: SortDir;
};

const pick = <T extends string>(
  value: string | string[] | undefined,
  allowed: readonly T[],
  fallback: T,
): T => {
  const v = Array.isArray(value) ? value[0] : value;
  return allowed.includes(v as T) ? (v as T) : fallback;
};

/** Parses (untrusted) list search params into a query with safe defaults. */
export function parseInvitationQuery(
  sp: Record<string, string | string[] | undefined>,
): InvitationQuery {
  const q = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const event = Array.isArray(sp.event) ? sp.event[0] : sp.event;
  const group = Array.isArray(sp.group) ? sp.group[0] : sp.group;
  const isId = (v: string | undefined): v is string =>
    !!v && /^[0-9a-f-]{36}$/i.test(v);
  return {
    q: (q ?? "").trim().slice(0, 100),
    status: pick(sp.status, statusFilters, "all"),
    event: isId(event) ? event : null,
    group: group === NO_GROUP || isId(group) ? group : null,
    // Groups unless the URL says otherwise; "tabela" like the other Polish admin slugs.
    view:
      (Array.isArray(sp.widok) ? sp.widok[0] : sp.widok) === "tabela"
        ? "table"
        : "groups",
    sort: pick(sp.sort, sortKeys, "name"),
    dir: pick(sp.dir, ["asc", "desc"] as const, "asc"),
  };
}

export function guestStatus(rsvps: { status: GuestStatus }[]): GuestStatus {
  if (rsvps.some((r) => r.status === "attending")) return "attending";
  if (rsvps.length > 0 && rsvps.every((r) => r.status === "declined"))
    return "declined";
  return "pending";
}

export async function listEvents() {
  return db
    .select({ id: events.id, name: events.name, startsAt: events.startsAt })
    .from(events)
    .orderBy(asc(events.startsAt), asc(events.sortOrder));
}

/** The couple's accommodation list (for the hotel shown on an invitation). */
export async function listHotels() {
  return db
    .select({
      id: accommodations.id,
      name: accommodations.name,
      address: accommodations.address,
    })
    .from(accommodations)
    .orderBy(asc(accommodations.sortOrder), asc(accommodations.name));
}

/** The couple's invitation groups, in their chosen order. */
export async function listGroups() {
  return db
    .select({
      id: invitationGroups.id,
      name: invitationGroups.name,
      color: invitationGroups.color,
    })
    .from(invitationGroups)
    .orderBy(asc(invitationGroups.sortOrder), asc(invitationGroups.createdAt));
}

export type InvitationGroup = Awaited<ReturnType<typeof listGroups>>[number];

/** Colour clusters inside the groups, in their order within each group. */
export async function listSubgroups() {
  return db
    .select({
      id: invitationSubgroups.id,
      groupId: invitationSubgroups.groupId,
      color: invitationSubgroups.color,
    })
    .from(invitationSubgroups)
    .orderBy(
      asc(invitationSubgroups.sortOrder),
      asc(invitationSubgroups.createdAt),
    );
}

export type InvitationSubgroup = Awaited<
  ReturnType<typeof listSubgroups>
>[number];

/** All invitations with derived RSVP figures (the list is small: ≤ ~150 rows). */
export async function listInvitations() {
  const rows = await db.query.invitations.findMany({
    columns: {
      id: true,
      token: true,
      displayName: true,
      maxGuests: true,
      allowPlusOne: true,
      defaultNeedsAccommodation: true,
      notesAdmin: true,
      groupId: true,
      subgroupId: true,
      boardOrder: true,
      rsvpSubmittedAt: true,
      lastOpenedAt: true,
      openCount: true,
      createdAt: true,
    },
    with: {
      guests: {
        orderBy: (g, { asc }) => [asc(g.sortOrder), asc(g.createdAt)],
        columns: {
          firstName: true,
          lastName: true,
          isChild: true,
          isPlusOne: true,
          email: true,
          phoneE164: true,
        },
        with: {
          rsvps: { columns: { eventId: true, status: true } },
          preferences: {
            columns: { diet: true, allergies: true, needsHighChair: true },
          },
        },
      },
      events: { columns: { eventId: true } },
      accommodation: { columns: { name: true } },
      logistics: {
        columns: {
          needsAccommodation: true,
          notes: true,
          notesUpdatedAt: true,
          notesHandledAt: true,
        },
      },
    },
  });

  return rows.map((inv) => {
    const statuses = inv.guests.map((g) => guestStatus(g.rsvps));
    const attending = statuses.filter((s) => s === "attending").length;
    const declined = statuses.filter((s) => s === "declined").length;
    const status: InvitationStatus = inv.rsvpSubmittedAt
      ? attending > 0
        ? "attending"
        : "declined"
      : inv.openCount > 0
        ? "opened"
        : "notOpened";
    const guestNames = inv.guests.map((g) =>
      [g.firstName, g.lastName].filter(Boolean).join(" "),
    );
    return {
      id: inv.id,
      token: inv.token,
      displayName: inv.displayName,
      maxGuests: inv.maxGuests,
      allowPlusOne: inv.allowPlusOne,
      notesAdmin: inv.notesAdmin,
      groupId: inv.groupId,
      subgroupId: inv.subgroupId,
      boardOrder: inv.boardOrder,
      rsvpSubmittedAt: inv.rsvpSubmittedAt,
      lastOpenedAt: inv.lastOpenedAt,
      openCount: inv.openCount,
      createdAt: inv.createdAt,
      guestNames,
      hotelName: inv.accommodation?.name ?? null,
      // Accommodation is answered once per invitation, for everyone attending.
      needsHotel: inv.logistics ? inv.logistics.needsAccommodation : null,
      hotelGuests: inv.logistics?.needsAccommodation ? attending : 0,
      // The couple's preset, until the household saves its own answer (people
      // counted as in getAdminAccommodation).
      hotelPresetGuests:
        !inv.logistics && inv.defaultNeedsAccommodation
          ? inv.rsvpSubmittedAt
            ? attending
            : inv.guests.length - declined
          : 0,
      guestCount: inv.guests.length,
      /** May bring a companion and hasn't added one yet. */
      companionPending:
        inv.allowPlusOne && !inv.guests.some((g) => g.isPlusOne),
      childCount: inv.guests.filter((g) => g.isChild).length,
      attending,
      declined,
      pending: inv.guests.length - attending - declined,
      status,
      eventIds: inv.events.map((e) => e.eventId),
      phone: inv.guests.find((g) => g.phoneE164)?.phoneE164 ?? null,
      householdNote: inv.logistics?.notes?.trim() || null,
      notesUpdatedAt: inv.logistics?.notesUpdatedAt ?? null,
      notesHandledAt: inv.logistics?.notesHandledAt ?? null,
      guestDetails: inv.guests.map((g, i): GuestDetail => ({
        name: guestNames[i]!,
        firstName: g.firstName.trim(),
        lastName: g.lastName.trim(),
        isChild: g.isChild,
        diet: g.preferences?.diet ?? "standard",
        allergies: g.preferences?.allergies?.trim() || null,
        needsHighChair: g.preferences?.needsHighChair ?? false,
        statusByEvent: Object.fromEntries(
          g.rsvps.map((r) => [r.eventId, r.status]),
        ),
      })),
      searchText: foldText(
        [
          inv.displayName,
          inv.token,
          inv.notesAdmin ?? "",
          ...guestNames,
          ...inv.guests.flatMap((g) => [g.email ?? "", g.phoneE164 ?? ""]),
        ].join(" "),
      ),
    };
  });
}

export type InvitationListRow = Awaited<
  ReturnType<typeof listInvitations>
>[number];

const statusRank: Record<InvitationStatus, number> = {
  notOpened: 0,
  opened: 1,
  declined: 2,
  attending: 3,
};

const collator = new Intl.Collator("pl", { sensitivity: "base" });

/** Filters and sorts the list in memory (search is diacritic-insensitive). */
export function applyInvitationQuery(
  rows: InvitationListRow[],
  query: InvitationQuery,
): InvitationListRow[] {
  const terms = foldText(query.q).split(/\s+/).filter(Boolean);
  const filtered = rows.filter((r) => {
    if (terms.some((t) => !r.searchText.includes(t))) return false;
    if (query.event && !r.eventIds.includes(query.event)) return false;
    if (query.group && (r.groupId ?? NO_GROUP) !== query.group) return false;
    switch (query.status) {
      case "all":
        return true;
      case "awaiting":
        return r.status === "notOpened" || r.status === "opened";
      default:
        return r.status === query.status;
    }
  });

  const byName = (a: InvitationListRow, b: InvitationListRow) =>
    collator.compare(a.displayName, b.displayName);
  const time = (d: Date | null) => d?.getTime() ?? -Infinity;
  const compare: Record<
    SortKey,
    (a: InvitationListRow, b: InvitationListRow) => number
  > = {
    name: byName,
    guests: (a, b) => a.guestCount - b.guestCount,
    status: (a, b) =>
      statusRank[a.status] - statusRank[b.status] || a.attending - b.attending,
    opened: (a, b) => time(a.lastOpenedAt) - time(b.lastOpenedAt),
    created: (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  };
  const sign = query.dir === "asc" ? 1 : -1;
  return filtered.sort(
    (a, b) => sign * compare[query.sort](a, b) || byName(a, b),
  );
}

/**
 * Filters like the list, but in the couple's own tile order (group view):
 * placed invitations first, the rest by name.
 */
export function applyBoardQuery(
  rows: InvitationListRow[],
  query: InvitationQuery,
): InvitationListRow[] {
  const place = (r: InvitationListRow) =>
    r.boardOrder ?? Number.MAX_SAFE_INTEGER;
  return applyInvitationQuery(rows, {
    ...query,
    sort: "name",
    dir: "asc",
  }).sort((a, b) => place(a) - place(b));
}

/** Totals over all invitations (unfiltered), for the summary strip. */
export function invitationTotals(rows: InvitationListRow[]) {
  const sum = (f: (r: InvitationListRow) => number) =>
    rows.reduce((n, r) => n + f(r), 0);
  return {
    invitations: rows.length,
    guests: sum((r) => r.guestCount),
    /** Headcount if every allowed companion comes. */
    guestsWithCompanions: sum(
      (r) => r.guestCount + (r.companionPending ? 1 : 0),
    ),
    attending: sum((r) => r.attending),
    declined: sum((r) => r.declined),
    pending: sum((r) => r.pending),
    hotelGuests: sum((r) => r.hotelGuests),
    hotelPresetGuests: sum((r) => r.hotelPresetGuests),
    hotelPresetInvitations: rows.filter((r) => r.hotelPresetGuests > 0).length,
    hotelInvitations: rows.filter((r) => r.needsHotel).length,
    responded: rows.filter((r) => r.rsvpSubmittedAt).length,
    opened: rows.filter((r) => r.openCount > 0).length,
  };
}

/** One invitation with everything the edit page shows, or undefined. */
export async function getInvitationDetail(id: string) {
  return db.query.invitations.findFirst({
    where: eq(invitations.id, id),
    with: {
      guests: {
        orderBy: (g, { asc }) => [asc(g.sortOrder), asc(g.createdAt)],
        with: {
          preferences: true,
          rsvps: { columns: { eventId: true, status: true } },
        },
      },
      events: { columns: { eventId: true } },
      logistics: true,
    },
  });
}

export type InvitationDetail = NonNullable<
  Awaited<ReturnType<typeof getInvitationDetail>>
>;

/**
 * Every guest, one row each, for the caterer and the venue: households in
 * name order, guests in their invitation order. Answers per event, diet,
 * allergies and table. Contact details are left out on purpose (RODO).
 */
export async function getGuestsForExport() {
  const rows = await db.query.invitations.findMany({
    columns: { displayName: true },
    with: {
      guests: {
        orderBy: (g, { asc }) => [asc(g.sortOrder), asc(g.createdAt)],
        columns: {
          firstName: true,
          lastName: true,
          isChild: true,
          childAge: true,
          isPlusOne: true,
        },
        with: {
          rsvps: { columns: { eventId: true, status: true } },
          preferences: {
            columns: {
              diet: true,
              allergies: true,
              needsHighChair: true,
              notes: true,
            },
          },
          seat: {
            columns: {},
            with: {
              piece: {
                columns: {},
                with: { table: { columns: { name: true, number: true } } },
              },
            },
          },
        },
      },
      events: { columns: { eventId: true } },
      logistics: { columns: { needsAccommodation: true, notes: true } },
    },
  });

  return rows
    .sort((a, b) => collator.compare(a.displayName, b.displayName))
    .flatMap((inv) => {
      const invited = new Set(inv.events.map((e) => e.eventId));
      return inv.guests.map((g) => {
        const table = g.seat?.piece.table ?? null;
        return {
          invitationName: inv.displayName,
          firstName: g.firstName,
          lastName: g.lastName,
          isChild: g.isChild,
          childAge: g.childAge,
          isPlusOne: g.isPlusOne,
          status: guestStatus(g.rsvps),
          /** Per event id: the answer, or null when not invited to it. */
          statusByEvent: (eventId: string): GuestStatus | null =>
            invited.has(eventId)
              ? (g.rsvps.find((r) => r.eventId === eventId)?.status ??
                "pending")
              : null,
          diet: g.preferences?.diet ?? "standard",
          allergies: g.preferences?.allergies?.trim() || null,
          needsHighChair: g.preferences?.needsHighChair ?? false,
          guestNotes: g.preferences?.notes?.trim() || null,
          table: table
            ? table.number != null
              ? `${table.number}. ${table.name}`
              : table.name
            : null,
          needsHotel: inv.logistics ? inv.logistics.needsAccommodation : null,
          householdNote: inv.logistics?.notes?.trim() || null,
        };
      });
    });
}
