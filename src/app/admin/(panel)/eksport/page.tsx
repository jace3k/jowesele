import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.export };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.export}
      todo="CSV exports (UTF-8 with BOM): guest list with RSVP per event, caterer diets, accommodation, transport. XLSX later."
    />
  );
}
