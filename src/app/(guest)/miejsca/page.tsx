import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.nav.venues };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.nav.venues}
      todo="Venues from events with Google/Apple Maps deep links, parking info, and transport: bus times, ride sharing."
    />
  );
}
