import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.guestbook };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.admin.nav.guestbook}
      todo="Guestbook moderation (stub)."
    />
  );
}
