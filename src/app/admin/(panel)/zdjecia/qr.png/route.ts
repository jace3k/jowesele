import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { qrPng, tableQrUrl } from "@/lib/qr";

/** GET /admin/zdjecia/qr.png — the table QR as a print-ready PNG. */
export async function GET() {
  await requireAdmin();
  const row = await db.query.settings.findFirst({
    columns: { tableQrToken: true },
    where: eq(settings.id, 1),
  });
  if (!row) return new Response(null, { status: 404 });
  const png = await qrPng(tableQrUrl(row.tableQrToken), 2048);
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": 'attachment; filename="kod-qr-zdjecia.png"',
      "Cache-Control": "private, no-store",
    },
  });
}
