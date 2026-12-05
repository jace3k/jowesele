import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.photos };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.admin.nav.photos}
      todo="Moderation (hide/unhide/delete) + streamed ZIP of originals."
    />
  );
}
