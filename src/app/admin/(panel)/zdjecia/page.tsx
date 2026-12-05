import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.photos };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.photos}
      todo="Moderation (hide/unhide/delete) + streamed ZIP of originals."
    />
  );
}
