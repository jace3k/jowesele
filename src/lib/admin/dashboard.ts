import "server-only";
import { and, asc, count, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  adminUsers,
  guestbookEntries,
  photos,
  songRequests,
} from "@/db/schema";
import {
  getAdminAccommodation,
  type AdminAccommodation,
} from "@/lib/admin/accommodation";
import {
  invitationTotals,
  listEvents,
  listInvitations,
  type Diet,
} from "@/lib/admin/invitations";
import { daysUntil, warsawIsoDay } from "@/lib/dates";
import { openNow } from "@/lib/guestbook/queries";

export type GeneratedTodoKey =
  | "awaiting"
  | "missingNames"
  | "guestbook"
  | "songs"
  | "notes"
  | "photos"
  | "hotel"
  | "siteReady"
  | "seating";

export type GeneratedTodo = {
  key: GeneratedTodoKey;
  count: number;
  href: string;
  urgent: boolean;
};

export type AwaitingRow = {
  id: string;
  displayName: string;
  guestNames: string[];
  openCount: number;
  lastOpenedAt: Date | null;
  phone: string | null;
};

export type NoteRow = {
  invitationId: string;
  displayName: string;
  text: string;
  writtenAt: Date | null;
  handledAt: Date | null;
};

export type MissingNameRow = {
  invitationId: string;
  displayName: string;
  /** Only the guests with an incomplete name; `name` is the part we have. */
  guests: { name: string; missing: "first" | "last" | "both" }[];
};

export type CateringSummary = {
  events: {
    id: string;
    name: string;
    adults: number;
    children: number;
    declined: number;
    pending: number;
  }[];
  /** Guests attending at least one event, by diet. */
  diets: Record<Diet, number>;
  allergies: { name: string; text: string }[];
  /** Attending children who need a high chair. */
  highChairs: number;
};

export type AdminTask = {
  id: string;
  title: string;
  dueOn: string | null;
  assigneeId: string | null;
  assigneeName: string | null;
  doneAt: Date | null;
};

export type DashboardData = {
  totals: ReturnType<typeof invitationTotals>;
  deadline: { at: Date | null; daysLeft: number | null };
  awaiting: { rows: AwaitingRow[]; count: number };
  /** Invitations to complete; `count` is their guests. */
  missingNames: { rows: MissingNameRow[]; count: number };
  notes: { open: NoteRow[]; handled: NoteRow[] };
  hotel: {
    households: AdminAccommodation["households"];
    places: AdminAccommodation["places"];
    totals: AdminAccommodation["totals"];
  };
  catering: CateringSummary;
  todos: GeneratedTodo[];
  tasks: { open: AdminTask[]; done: AdminTask[] };
  admins: { id: string; name: string }[];
};

const AWAITING_ROWS = 8;
/** The "not answered" item turns urgent this many days before the deadline. */
const URGENT_DAYS = 7;

/** To-do items the app derives from data, in display order; only non-zero ones. */
export function generatedTodos(input: {
  awaiting: number;
  missingNames: number;
  guestbookPending: number;
  songsPending: number;
  openNotes: number;
  photosFailed: number;
  hotelUnassigned: number;
  siteReady: boolean;
  seatingVisible: boolean;
  daysLeft: number | null;
}): GeneratedTodo[] {
  const { daysLeft } = input;
  const all: GeneratedTodo[] = [
    {
      key: "awaiting",
      count: input.awaiting,
      href: "/admin/zaproszenia?status=awaiting",
      urgent: daysLeft !== null && daysLeft <= URGENT_DAYS,
    },
    {
      key: "missingNames",
      count: input.missingNames,
      href: "#missing-names",
      urgent: false,
    },
    {
      key: "guestbook",
      count: input.guestbookPending,
      href: "/admin/ksiega-gosci?status=pending",
      urgent: false,
    },
    {
      key: "songs",
      count: input.songsPending,
      href: "/admin/muzyka?status=pending",
      urgent: false,
    },
    { key: "notes", count: input.openNotes, href: "#notes", urgent: false },
    {
      key: "photos",
      count: input.photosFailed,
      href: "/admin/zdjecia?status=issues",
      urgent: false,
    },
    {
      key: "hotel",
      count: input.hotelUnassigned,
      href: "/admin/noclegi",
      urgent: false,
    },
    {
      key: "siteReady",
      count: input.siteReady ? 0 : 1,
      href: "/admin/ustawienia",
      urgent: false,
    },
    {
      key: "seating",
      count: !input.seatingVisible && daysLeft !== null && daysLeft < 0 ? 1 : 0,
      href: "/admin/stoly",
      urgent: false,
    },
  ];
  return all.filter((t) => t.count > 0);
}

const collator = new Intl.Collator("pl", { sensitivity: "base" });
const time = (d: Date | null) => d?.getTime() ?? 0;

/** Everything `/admin` shows. RSVP figures come from the invitations list, hotel figures from Noclegi. */
export async function getDashboard(
  now: Date = new Date(),
): Promise<DashboardData> {
  const [
    invitations,
    events,
    accommodation,
    settings,
    [guestbook],
    [songs],
    [failedPhotos],
    admins,
    taskRows,
  ] = await Promise.all([
    listInvitations(),
    listEvents(),
    getAdminAccommodation(),
    db.query.settings.findFirst({
      columns: { rsvpDeadline: true, siteReady: true, seatingVisible: true },
    }),
    db
      .select({ n: count() })
      .from(guestbookEntries)
      // Sealed time capsules wait in "pending" until their day; the
      // guestbook page doesn't list them, so neither does this count.
      .where(
        and(eq(guestbookEntries.status, "pending"), openNow(warsawIsoDay(now))),
      ),
    db
      .select({ n: count() })
      .from(songRequests)
      .where(eq(songRequests.status, "pending")),
    db.select({ n: count() }).from(photos).where(eq(photos.status, "failed")),
    db
      .select({ id: adminUsers.id, name: adminUsers.name })
      .from(adminUsers)
      .orderBy(asc(adminUsers.name)),
    db.query.adminTasks.findMany({
      with: { assignee: { columns: { name: true } } },
    }),
  ]);

  const deadlineAt = settings?.rsvpDeadline ?? null;
  const daysLeft = deadlineAt ? daysUntil(warsawIsoDay(deadlineAt), now) : null;

  const awaitingAll = invitations
    .filter((r) => r.status === "notOpened" || r.status === "opened")
    .sort(
      (a, b) =>
        Number(a.openCount > 0) - Number(b.openCount > 0) ||
        time(a.lastOpenedAt) - time(b.lastOpenedAt) ||
        collator.compare(a.displayName, b.displayName),
    );

  const missingNames = missingNameRows(invitations);
  const missingNameCount = missingNames.reduce(
    (n, r) => n + r.guests.length,
    0,
  );

  const noteRows: NoteRow[] = invitations
    .filter((r) => r.householdNote)
    .map((r) => ({
      invitationId: r.id,
      displayName: r.displayName,
      text: r.householdNote!,
      writtenAt: r.notesUpdatedAt,
      handledAt: r.notesHandledAt,
    }))
    .sort((a, b) => time(b.writtenAt) - time(a.writtenAt));
  const openNotes = noteRows.filter((n) => !n.handledAt);

  const hotelHouseholds = accommodation.households
    .filter((h) => h.needs && !h.declined)
    .sort((a, b) => collator.compare(a.displayName, b.displayName));

  const catering = cateringSummary(invitations, events);

  const tasks: AdminTask[] = taskRows.map((t) => ({
    id: t.id,
    title: t.title,
    dueOn: t.dueOn,
    assigneeId: t.assigneeId,
    assigneeName: t.assignee?.name ?? null,
    doneAt: t.doneAt,
  }));
  const created = new Map(taskRows.map((t) => [t.id, t.createdAt.getTime()]));
  const open = tasks
    .filter((t) => !t.doneAt)
    .sort(
      (a, b) =>
        (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999") ||
        created.get(a.id)! - created.get(b.id)!,
    );
  const done = tasks
    .filter((t) => t.doneAt)
    .sort((a, b) => time(b.doneAt) - time(a.doneAt));

  return {
    totals: invitationTotals(invitations),
    deadline: { at: deadlineAt, daysLeft },
    awaiting: {
      rows: awaitingAll.slice(0, AWAITING_ROWS).map((r) => ({
        id: r.id,
        displayName: r.displayName,
        guestNames: r.guestNames,
        openCount: r.openCount,
        lastOpenedAt: r.lastOpenedAt,
        phone: r.phone,
      })),
      count: awaitingAll.length,
    },
    missingNames: { rows: missingNames, count: missingNameCount },
    notes: {
      open: openNotes,
      handled: noteRows.filter((n) => n.handledAt),
    },
    hotel: {
      households: hotelHouseholds,
      places: accommodation.places,
      totals: accommodation.totals,
    },
    catering,
    todos: generatedTodos({
      awaiting: awaitingAll.length,
      missingNames: missingNameCount,
      guestbookPending: guestbook?.n ?? 0,
      songsPending: songs?.n ?? 0,
      openNotes: openNotes.length,
      photosFailed: failedPhotos?.n ?? 0,
      hotelUnassigned: accommodation.totals.unassigned,
      siteReady: settings?.siteReady ?? false,
      seatingVisible: settings?.seatingVisible ?? false,
      daysLeft,
    }),
    tasks: { open, done },
    admins,
  };
}

function missingNameRows(
  invitations: Awaited<ReturnType<typeof listInvitations>>,
): MissingNameRow[] {
  return invitations
    .map((inv) => ({
      invitationId: inv.id,
      displayName: inv.displayName,
      guests: inv.guestDetails
        .filter((g) => !g.firstName || !g.lastName)
        .map((g): MissingNameRow["guests"][number] => ({
          name: g.firstName || g.lastName,
          missing: g.firstName ? "last" : g.lastName ? "first" : "both",
        })),
    }))
    .filter((r) => r.guests.length > 0)
    .sort((a, b) => collator.compare(a.displayName, b.displayName));
}

function cateringSummary(
  invitations: Awaited<ReturnType<typeof listInvitations>>,
  events: Awaited<ReturnType<typeof listEvents>>,
): CateringSummary {
  const guests = invitations.flatMap((inv) =>
    inv.guestDetails.map((g) => ({ ...g, eventIds: inv.eventIds })),
  );
  const diets: Record<Diet, number> = {
    standard: 0,
    vegetarian: 0,
    vegan: 0,
    gluten_free: 0,
    other: 0,
  };
  const allergies: CateringSummary["allergies"] = [];
  let highChairs = 0;
  for (const g of guests) {
    const attendsAny = Object.values(g.statusByEvent).includes("attending");
    if (!attendsAny) continue;
    diets[g.diet] += 1;
    if (g.allergies) allergies.push({ name: g.name, text: g.allergies });
    if (g.isChild && g.needsHighChair) highChairs += 1;
  }
  return {
    events: events.map((e) => {
      const row = {
        id: e.id,
        name: e.name,
        adults: 0,
        children: 0,
        declined: 0,
        pending: 0,
      };
      for (const g of guests) {
        if (!g.eventIds.includes(e.id)) continue;
        const status = g.statusByEvent[e.id] ?? "pending";
        if (status === "attending") {
          if (g.isChild) row.children += 1;
          else row.adults += 1;
        } else if (status === "declined") row.declined += 1;
        else row.pending += 1;
      }
      return row;
    }),
    diets,
    allergies: allergies.sort((a, b) => collator.compare(a.name, b.name)),
    highChairs,
  };
}
