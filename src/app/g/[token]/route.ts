import { isWellFormedToken } from "@/lib/tokens";

/**
 * GET /g/[token] — entry point from the printed QR code.
 *
 * TODO(guest-flow):
 *  - consume("tokenLookup", clientIp) → friendly 429 page
 *  - look up invitations.token; unknown → redirect to friendly error page
 *  - setGuestSession("invitation", invitation.id, invitation.sessionVersion)
 *  - update last_opened_at = now(), open_count = open_count + 1
 *  - redirect("/")
 */
export async function GET(_req: Request, ctx: RouteContext<"/g/[token]">) {
  const { token } = await ctx.params;
  if (!isWellFormedToken(token)) {
    return new Response("Nieprawidłowy link", { status: 404 });
  }
  return new Response("Not implemented", { status: 501 });
}
