import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.events };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.admin.nav.events}
      todo="Events CRUD + which invitations are invited."
    />
  );
}
