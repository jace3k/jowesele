import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.invitations };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.invitations}
      todo="Invitations + guests CRUD, search, regenerate token (bump session_version), copy link, QR preview."
    />
  );
}
