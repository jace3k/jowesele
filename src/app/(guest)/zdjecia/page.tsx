import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.nav.photos };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.nav.photos}
      todo="Multi-file upload to POST /api/photos with progress + client-side size check; gallery of ready photos via /media with lightbox."
    />
  );
}
