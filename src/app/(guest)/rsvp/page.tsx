import { PagePlaceholder } from "@/components/page-placeholder";
import { pl } from "@/content/pl";

export const metadata = { title: pl.nav.rsvp };

export default function Page() {
  return (
    <PagePlaceholder
      title={pl.nav.rsvp}
      todo="RSVP form: per guest per event, plus-one, diet/allergies, high chair, logistics, contact + SMS consent. Server Action + lib/validation/rsvp.ts; read-only after settings.rsvp_deadline."
    />
  );
}
