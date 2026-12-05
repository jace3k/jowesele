import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.nav.accommodation };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.nav.accommodation}
      todo="Accommodations list from DB."
    />
  );
}
