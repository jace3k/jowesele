import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.music };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.music}
      todo="Song requests list (stub)."
    />
  );
}
