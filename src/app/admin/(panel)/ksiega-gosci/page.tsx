import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.guestbook };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.guestbook}
      todo="Guestbook moderation (stub)."
    />
  );
}
