import "server-only";

export type CsvValue = string | number | null;

/**
 * Quoted, with spreadsheet formula prefixes neutralised (CSV injection).
 */
function cell(value: CsvValue): string {
  let s = value === null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/**
 * A CSV download: semicolon-separated with a UTF-8 BOM and CRLF line ends,
 * which is what Polish Excel opens correctly with a double click.
 */
export function csvResponse(filename: string, rows: CsvValue[][]): Response {
  const body = `﻿${rows.map((r) => r.map(cell).join(";")).join("\r\n")}\r\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
