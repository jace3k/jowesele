import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.events };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.events}
      todo="Events CRUD + which invitations are invited."
    />
  );
}
