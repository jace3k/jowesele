import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.tables };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.admin.nav.tables}
      todo="Seating plan: tables + simple guest assignment (stub; drag & drop later)."
    />
  );
}
