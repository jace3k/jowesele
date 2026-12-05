import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.settings };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.admin.nav.settings}
      todo="Settings: RSVP deadline, feature toggles, regenerate table QR token."
    />
  );
}
