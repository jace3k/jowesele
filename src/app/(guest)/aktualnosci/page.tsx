import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.nav.announcements };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.nav.announcements}
      todo="Published announcements, pinned first."
    />
  );
}
