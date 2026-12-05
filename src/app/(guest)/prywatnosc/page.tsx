import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.nav.privacy };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.nav.privacy}
      todo="RODO privacy notice: controller, purpose, retention, rights, contact."
    />
  );
}
