import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.nav.music };

export default function Page() {
  return (
    <PagePlaceholder title={pl.nav.music} todo="Song request form (stub)." />
  );
}
