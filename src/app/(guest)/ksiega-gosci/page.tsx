import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.nav.guestbook };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.nav.guestbook}
      todo="Guestbook form + approved entries (stub)."
    />
  );
}
