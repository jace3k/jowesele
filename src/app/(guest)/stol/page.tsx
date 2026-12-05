import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.nav.seat };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.nav.seat}
      todo="Show guest's table when settings.seating_visible (stub)."
    />
  );
}
