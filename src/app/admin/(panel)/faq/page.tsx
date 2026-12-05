import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.faq };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.admin.nav.faq}
      todo="FAQ CRUD (markdown), ordering, publish toggle."
    />
  );
}
