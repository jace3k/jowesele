import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.nav.plan };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.nav.plan}
      todo="Timeline per event from schedule_items (only events in invitation_events)."
    />
  );
}
