import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { invitations } from "@/db/schema";
import {
  invitationsPdfResponse,
  pdfBackground,
} from "@/lib/admin/invitation-pdf-response";
import { requireAdmin } from "@/lib/auth/session";
import { slugify } from "@/lib/slug";
import { shortId } from "@/lib/tokens";

/** GET /admin/zaproszenia/[id]/pdf?bg=wood|paper: one invitation's printable PDF. Admin only. */
export async function GET(
  request: Request,
  ctx: RouteContext<"/admin/zaproszenia/[id]/pdf">,
) {
  await requireAdmin();
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });

  const invitation = await db.query.invitations.findFirst({
    columns: { id: true, displayName: true },
    where: eq(invitations.id, id),
  });
  if (!invitation) return new Response(null, { status: 404 });

  return invitationsPdfResponse(
    [invitation.id],
    pdfBackground(new URL(request.url).searchParams),
    `${slugify(invitation.displayName)}-${shortId(invitation.id)}.pdf`,
  );
}
