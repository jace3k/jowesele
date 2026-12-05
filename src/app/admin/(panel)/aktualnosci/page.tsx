import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.announcements };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.announcements}
      todo="Announcements CRUD (markdown), optional email/SMS notify."
    />
  );
}
