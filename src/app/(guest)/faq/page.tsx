import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.nav.faq };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.nav.faq}
      todo="Published faq_items rendered from markdown."
    />
  );
}
