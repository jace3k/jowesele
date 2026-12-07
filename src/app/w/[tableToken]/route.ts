import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { readGuestSession, setGuestSession } from "@/lib/guest-session";
import { getCurrentInvitation } from "@/lib/invitation-access";
import { getPhotoSettings } from "@/lib/photos/viewer";
import { clientIp, consume, isLimited } from "@/lib/rate-limit";
import {
  isWellFormedCrewToken,
  safeEqual,
  tableSessionVersion,
} from "@/lib/tokens";

/**
 * GET /w/[tableToken] — shared wedding-day table QR: photo upload without a
 * personal invitation. A guest who already has a valid invitation cookie
 * keeps it (it grants more) and just lands on the photos page.
 *
 * Each phone gets its own session id (`sub`), so upload rate limits apply per
 * phone, not per IP: the whole venue usually shares one Wi-Fi / carrier IP.
 * For the same reason only failed scans count towards the brute-force limit.
 */
export async function GET(req: Request, ctx: RouteContext<"/w/[tableToken]">) {
  const { tableToken } = await ctx.params;
  if (await getCurrentInvitation()) redirect("/zdjecia");

  const ip = clientIp(req.headers);
  if (!(await isLimited("tokenLookup", ip)).ok) redirect("/?kod=limit");

  const { tableQrToken } = await getPhotoSettings();
  if (
    !tableQrToken ||
    !isWellFormedCrewToken(tableToken) ||
    !safeEqual(tableToken, tableQrToken)
  ) {
    await consume("tokenLookup", ip);
    redirect("/?kod=blad");
  }

  const ver = tableSessionVersion(tableQrToken);
  const current = await readGuestSession();
  if (current?.kind !== "table" || current.ver !== ver) {
    await setGuestSession("table", randomUUID(), ver);
  }
  redirect("/zdjecia");
}
