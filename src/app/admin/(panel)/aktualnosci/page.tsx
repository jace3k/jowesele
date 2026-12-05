import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.announcements };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.admin.nav.announcements}
      todo="Announcements CRUD (markdown), optional email/SMS notify."
    />
  );
}
