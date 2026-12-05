import { requireAdmin } from "@/lib/auth/session";
import {
  invitationsPdfResponse,
  pdfBackground,
} from "@/lib/admin/invitation-pdf-response";
import {
  applyInvitationQuery,
  listInvitations,
  parseInvitationQuery,
} from "@/lib/admin/invitations";

/**
 * GET /admin/zaproszenia/pdf?bg=wood|paper&q=&status=&event=&sort=&dir=
 * Every invitation the list shows for the same filters and order, one A5
 * page each, in a single PDF for printing. Admin only.
 */
export async function GET(request: Request) {
  await requireAdmin();
  const params = new URL(request.url).searchParams;
  const query = parseInvitationQuery(Object.fromEntries(params));
  const rows = applyInvitationQuery(await listInvitations(), query);
  const background = pdfBackground(params);
  return invitationsPdfResponse(
    rows.map((r) => r.id),
    background,
    `zaproszenia-${background}.pdf`,
  );
}
