import { pl } from "@/content/pl";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime, formatIsoDay, warsawIsoDay } from "@/lib/dates";
import { getEntriesForExport } from "@/lib/guestbook/queries";

const t = pl.admin.guestbook;

/**
 * Semicolon-separated (what Polish Excel expects), quoted, and with
 * spreadsheet formula prefixes neutralised (CSV injection).
 */
function cell(value: string | number | null): string {
  let s = value === null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** GET /admin/ksiega-gosci/eksport.csv — every entry, oldest first. */
export async function GET() {
  await requireAdmin();
  const rows = await getEntriesForExport();
  const c = t.csv;
  const yes = (b: boolean) => (b ? c.yes : c.no);

  const lines = [
    [
      c.createdAt,
      c.author,
      c.invitation,
      c.source,
      c.status,
      c.prompt,
      c.message,
      c.reply,
      c.pinned,
      c.flagged,
      c.capsule,
      c.hearts,
    ],
    ...rows.map((r) => [
      formatDateTime(r.createdAt),
      r.authorName,
      r.invitationName,
      t.source[r.source],
      t.statusLabel[r.status],
      r.prompt
        ? (pl.guestbook.prompts[r.prompt as keyof typeof pl.guestbook.prompts]
            ?.label ?? r.prompt)
        : null,
      r.sealed ? c.sealedText : r.message,
      r.coupleReply,
      yes(r.pinned),
      yes(r.flagged),
      r.sealedUntil ? formatIsoDay(r.sealedUntil) : null,
      r.hearts,
    ]),
  ];
  const body = `﻿${lines.map((l) => l.map(cell).join(";")).join("\r\n")}\r\n`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ksiega-gosci-${warsawIsoDay(new Date())}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
