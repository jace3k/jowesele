import "server-only";
import { pl } from "@/content/pl";
import { db } from "@/db";
import {
  renderInvitationsPdf,
  type PdfBackground,
} from "@/lib/pdf/invitation-pdf";
import { loadPrintInvitations } from "./invitation-print";

/** `?bg=paper` selects the light background; anything else is the wood one. */
export const pdfBackground = (params: URLSearchParams): PdfBackground =>
  params.get("bg") === "paper" ? "paper" : "wood";

/** The printable PDF for these invitations (in order), as a download. Caller checks admin. */
export async function invitationsPdfResponse(
  ids: string[],
  background: PdfBackground,
  fileName: string,
): Promise<Response> {
  const [invitations, settings] = await Promise.all([
    loadPrintInvitations(ids),
    db.query.settings.findFirst({
      columns: { coupleNames: true, weddingDate: true, rsvpDeadline: true },
    }),
  ]);
  if (invitations.length === 0) return new Response(null, { status: 404 });

  const pdf = await renderInvitationsPdf(invitations, {
    background,
    couple: settings?.coupleNames ?? pl.home.coupleFallback,
    weddingDate: settings?.weddingDate ?? new Date().toISOString().slice(0, 10),
    rsvpDeadline: settings?.rsvpDeadline ?? null,
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
