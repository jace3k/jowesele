import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.faq };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.faq}
      todo="FAQ CRUD (markdown), ordering, publish toggle."
    />
  );
}
