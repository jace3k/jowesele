import { pl } from "@/content/pl";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime, warsawIsoDay } from "@/lib/dates";
import { getMoments, getSongsForExport } from "@/lib/music/queries";

const t = pl.admin.music;

/**
 * Semicolon-separated (what Polish Excel expects), quoted, and with
 * spreadsheet formula prefixes neutralised (CSV injection).
 */
function cell(value: string | number | null): string {
  let s = value === null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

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

  const lines: (string | number | null)[][] = [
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
  const body = `﻿${lines.map((l) => l.map(cell).join(";")).join("\r\n")}\r\n`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="muzyka-dla-dj-${warsawIsoDay(new Date())}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
