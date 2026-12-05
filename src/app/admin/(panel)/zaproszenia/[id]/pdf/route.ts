import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { invitations } from "@/db/schema";
import {
  invitationsPdfResponse,
  pdfOptions,
} from "@/lib/admin/invitation-pdf-response";
import { requireAdmin } from "@/lib/auth/session";
import { slugify } from "@/lib/slug";
import { shortId } from "@/lib/tokens";

/** GET /admin/zaproszenia/[id]/pdf?bg=wood|paper&size=a5|a6: one invitation's printable PDF. Admin only. */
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

  const options = pdfOptions(new URL(request.url).searchParams);
  return invitationsPdfResponse(
    [invitation.id],
    options,
    `${slugify(invitation.displayName)}-${shortId(invitation.id)}-${options.size}.pdf`,
  );
}
