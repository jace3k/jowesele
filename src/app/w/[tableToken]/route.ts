import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { readGuestSession, setGuestSession } from "@/lib/guest-session";
import { getCurrentInvitation } from "@/lib/invitation-access";
import { clientIp, consume } from "@/lib/rate-limit";
import {
  isWellFormedCrewToken,
  safeEqual,
  tableSessionVersion,
} from "@/lib/tokens";

/**
 * GET /w/[tableToken] — shared wedding-day table QR: photo upload without a
 * personal invitation. A guest who already has a valid invitation cookie
 * keeps it (it grants more) and just lands on the photos page.
 */
export async function GET(
  req: Request,
  ctx: RouteContext<"/w/[tableToken]">,
) {
  const { tableToken } = await ctx.params;
  if (await getCurrentInvitation()) redirect("/zdjecia");

  if (!(await consume("tokenLookup", clientIp(req.headers))).ok) {
    redirect("/?kod=limit");
  }
  const row = await db.query.settings.findFirst({
    columns: { tableQrToken: true },
    where: eq(settings.id, 1),
  });
  if (
    !row ||
    !isWellFormedCrewToken(tableToken) ||
    !safeEqual(tableToken, row.tableQrToken)
  ) {
    redirect("/?kod=blad");
  }

  const ver = tableSessionVersion(row.tableQrToken);
  const current = await readGuestSession();
  if (current?.kind !== "table" || current.ver !== ver) {
    await setGuestSession("table", "table", ver);
  }
  redirect("/zdjecia");
}
