import { pl } from "@/content/pl";
import { getGuestsForExport, listEvents } from "@/lib/admin/invitations";
import { requireAdmin } from "@/lib/auth/session";
import { type CsvValue, csvResponse } from "@/lib/csv";
import { warsawIsoDay } from "@/lib/dates";

const t = pl.admin.invitations;

/**
 * GET /admin/zaproszenia/eksport.csv — every guest, one row each, for the
 * caterer (diets, allergies, high chairs) and the venue (head counts per
 * event, tables). Filter in the spreadsheet; the file is always complete.
 */
export async function GET() {
  await requireAdmin();
  const [events, guests] = await Promise.all([
    listEvents(),
    getGuestsForExport(),
  ]);
  const c = t.csv;
  const yes = (b: boolean) => (b ? c.yes : c.no);

  const lines: CsvValue[][] = [
    [
      c.invitation,
      c.firstName,
      c.lastName,
      c.child,
      c.childAge,
      c.plusOne,
      c.status,
      ...events.map((e) => e.name),
      c.diet,
      c.allergies,
      c.highChair,
      c.guestNotes,
      c.table,
      c.hotel,
      c.householdNote,
    ],
    ...guests.map((g) => [
      g.invitationName,
      g.firstName,
      g.lastName,
      yes(g.isChild),
      g.isChild ? g.childAge : null,
      yes(g.isPlusOne),
      t.guestStatus[g.status],
      ...events.map((e) => {
        const s = g.statusByEvent(e.id);
        return s ? t.guestStatus[s] : c.notInvited;
      }),
      pl.invitation.diets[g.diet],
      g.allergies,
      yes(g.needsHighChair),
      g.guestNotes,
      g.table,
      g.needsHotel === null
        ? c.noAnswer
        : g.needsHotel
          ? c.hotelYes
          : c.hotelNo,
      g.householdNote,
    ]),
  ];
  return csvResponse(`lista-gosci-${warsawIsoDay(new Date())}.csv`, lines);
}
