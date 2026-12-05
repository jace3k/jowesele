import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.music };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.admin.nav.music}
      todo="Song requests list (stub)."
    />
  );
}
