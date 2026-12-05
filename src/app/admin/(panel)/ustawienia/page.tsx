import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.settings };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.settings}
      todo="Settings: RSVP deadline, feature toggles, regenerate table QR token."
    />
  );
}
