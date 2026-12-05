import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.nav.home}
      todo="Public landing (names, date, countdown, manual code entry) without session; personalized home with RSVP status with guest session."
    />
  );
}
