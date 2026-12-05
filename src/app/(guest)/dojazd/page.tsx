import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.nav.transport };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.nav.transport}
      todo="Transport info: bus times, ride sharing."
    />
  );
}
