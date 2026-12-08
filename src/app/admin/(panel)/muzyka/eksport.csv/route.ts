import { pl } from "@/content/pl";
import { requireAdmin } from "@/lib/auth/session";
import { type CsvValue, csvResponse } from "@/lib/csv";
import { formatDateTime, warsawIsoDay } from "@/lib/dates";
import { getMoments, getSongsForExport } from "@/lib/music/queries";

const t = pl.admin.music;

/**
 * GET /admin/muzyka/eksport.csv — for the DJ: key moments first, then every
 * request by type and votes (with moderation and DJ status columns).
 */
export async function GET() {
  await requireAdmin();
  const [moments, songs] = await Promise.all([
    getMoments(),
    getSongsForExport(),
  ]);
  const c = t.csv;

  const lines: CsvValue[][] = [
    [
      c.kind,
      c.moment,
      c.title,
      c.artist,
      c.link,
      c.votes,
      c.status,
      c.djStatus,
      c.dedication,
      c.requester,
      c.invitation,
      c.source,
      c.createdAt,
    ],
    ...moments.map((m) => [
      c.momentKind,
      m.label,
      m.title,
      m.artist,
      m.link,
      null,
      m.surprise ? c.surprise : null,
      null,
      m.note,
      null,
      null,
      null,
      null,
    ]),
    ...songs.map((s) => [
      t.kind[s.kind],
      null,
      s.title,
      s.artist,
      s.link,
      s.kind === "request" ? s.votes : null,
      t.statusLabel[s.status],
      t.djStatusLabel[s.djStatus],
      s.dedication,
      s.requesterName,
      s.invitationName,
      t.source[s.source],
      formatDateTime(s.createdAt),
    ]),
  ];
  return csvResponse(`muzyka-dla-dj-${warsawIsoDay(new Date())}.csv`, lines);
}
