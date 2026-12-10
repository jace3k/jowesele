import { requireAdmin } from "@/lib/auth/session";
import { invitationsPdfResponse } from "@/lib/admin/invitation-pdf-response";
import {
  applyInvitationQuery,
  listInvitations,
  parseInvitationQuery,
} from "@/lib/admin/invitations";

/**
 * GET /admin/zaproszenia/pdf?q=&status=&event=&sort=&dir=
 * Every invitation the list shows for the same filters and order, one A6
 * page each, in a single PDF. Admin only.
 */
export async function GET(request: Request) {
  await requireAdmin();
  const params = new URL(request.url).searchParams;
  const query = parseInvitationQuery(Object.fromEntries(params));
  const rows = applyInvitationQuery(await listInvitations(), query);
  return invitationsPdfResponse(
    rows.map((r) => r.id),
    "zaproszenia.pdf",
  );
}
