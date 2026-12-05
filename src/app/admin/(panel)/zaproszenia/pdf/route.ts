import { requireAdmin } from "@/lib/auth/session";
import {
  invitationsPdfResponse,
  pdfOptions,
} from "@/lib/admin/invitation-pdf-response";
import {
  applyInvitationQuery,
  listInvitations,
  parseInvitationQuery,
} from "@/lib/admin/invitations";

/**
 * GET /admin/zaproszenia/pdf?bg=wood|paper&size=a5|a6&q=&status=&event=&sort=&dir=
 * Every invitation the list shows for the same filters and order, one A5
 * page each (A5, or A6 for a 16×11 cm envelope), in a single PDF. Admin only.
 */
export async function GET(request: Request) {
  await requireAdmin();
  const params = new URL(request.url).searchParams;
  const query = parseInvitationQuery(Object.fromEntries(params));
  const rows = applyInvitationQuery(await listInvitations(), query);
  const options = pdfOptions(params);
  return invitationsPdfResponse(
    rows.map((r) => r.id),
    options,
    `zaproszenia-${options.size}-${options.background}.pdf`,
  );
}
