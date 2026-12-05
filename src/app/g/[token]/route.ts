import { redirect } from "next/navigation";
import { openInvitationByToken } from "@/lib/invitation-access";
import { clientIp } from "@/lib/rate-limit";

/**
 * GET /g/[token] — entry point from the printed QR code. Valid token: sets
 * the guest cookie and opens the invitation page. Otherwise back to the home
 * page, where the code dialog opens with the matching message.
 */
export async function GET(req: Request, ctx: RouteContext<"/g/[token]">) {
  const { token } = await ctx.params;
  const result = await openInvitationByToken(token, clientIp(req.headers));
  if (result === "ok") redirect("/zaproszenie");
  redirect(result === "limited" ? "/?kod=limit" : "/?kod=blad");
}
