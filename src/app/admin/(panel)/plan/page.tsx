import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.plan };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.admin.nav.plan}
      todo="Schedule items CRUD per event."
    />
  );
}
