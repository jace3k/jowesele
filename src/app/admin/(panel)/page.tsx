import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.dashboard };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.admin.nav.dashboard}
      todo="Counts: invited, responded, attending/declined/pending per event, diets, children, accommodation, transport, unopened invitations."
    />
  );
}
