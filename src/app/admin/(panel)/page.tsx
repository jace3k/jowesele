import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.dashboard };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.dashboard}
      todo="Counts: invited, responded, attending/declined/pending per event, diets, children, accommodation, transport, unopened invitations."
    />
  );
}
