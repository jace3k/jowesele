import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.accommodation };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.accommodation}
      todo="Accommodations CRUD."
    />
  );
}
