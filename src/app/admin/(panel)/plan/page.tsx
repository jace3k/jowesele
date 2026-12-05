import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.plan };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.plan}
      todo="Schedule items CRUD per event."
    />
  );
}
