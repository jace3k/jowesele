import "server-only";
import { pl } from "@/content/pl";
import { db } from "@/db";
import {
  renderInvitationsPdf,
  type PdfBackground,
  type PdfSize,
} from "@/lib/pdf/invitation-pdf";
import { loadPrintInvitations } from "./invitation-print";

export type PdfOptions = { background: PdfBackground; size: PdfSize };

/** `?bg=paper|wood&size=a5|a6`; unknown values fall back to wood and A5. */
export const pdfOptions = (params: URLSearchParams): PdfOptions => ({
  background: params.get("bg") === "paper" ? "paper" : "wood",
  size: params.get("size") === "a6" ? "a6" : "a5",
});

/** The printable PDF for these invitations (in order), as a download. Caller checks admin. */
export async function invitationsPdfResponse(
  ids: string[],
  { background, size }: PdfOptions,
  fileName: string,
): Promise<Response> {
  const [invitations, settings] = await Promise.all([
    loadPrintInvitations(ids),
    db.query.settings.findFirst({
      columns: {
        coupleNames: true,
        weddingDate: true,
        rsvpDeadline: true,
        contactPhones: true,
      },
    }),
  ]);
  if (invitations.length === 0) return new Response(null, { status: 404 });

  const pdf = await renderInvitationsPdf(invitations, {
    background,
    size,
    couple: settings?.coupleNames ?? pl.home.coupleFallback,
    weddingDate: settings?.weddingDate ?? new Date().toISOString().slice(0, 10),
    rsvpDeadline: settings?.rsvpDeadline ?? null,
    contactPhones: settings?.contactPhones ?? [],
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
