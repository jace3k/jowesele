import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { invitations } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { invitationUrl, qrPng, qrSvg } from "@/lib/qr";
import { shortId } from "@/lib/tokens";

/** ASCII file-name slug from a Polish display name ("Łucja Żak" → "lucja-zak"). */
function slugify(s: string): string {
  return (
    s
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .replace(/[łŁ]/g, "l")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "zaproszenie"
  );
}

/**
 * GET /admin/zaproszenia/[id]/qr?format=svg|png&download=1
 * The invitation's QR code (same URL as the printed one). Admin only.
 */
export async function GET(
  request: Request,
  ctx: RouteContext<"/admin/zaproszenia/[id]/qr">,
) {
  await requireAdmin();
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });

  const invitation = await db.query.invitations.findFirst({
    columns: { id: true, token: true, displayName: true },
    where: eq(invitations.id, id),
  });
  if (!invitation) return new Response(null, { status: 404 });

  const params = new URL(request.url).searchParams;
  const png = params.get("format") === "png";
  const url = invitationUrl(invitation.token);
  const body = png ? new Uint8Array(await qrPng(url)) : await qrSvg(url);
  const name = `${slugify(invitation.displayName)}-${shortId(invitation.id)}.${png ? "png" : "svg"}`;

  return new Response(body, {
    headers: {
      "Content-Type": png ? "image/png" : "image/svg+xml; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      ...(params.get("download") === "1" && {
        "Content-Disposition": `attachment; filename="${name}"`,
      }),
    },
  });
}
