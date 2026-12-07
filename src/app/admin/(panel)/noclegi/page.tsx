import { AccommodationTabs } from "@/components/admin/accommodation/accommodation-tabs";
import {
  ACCOMMODATION_TABS,
  type AccommodationTab,
  ASSIGN_TAB,
  PLACES_TAB,
} from "@/components/admin/accommodation/tab-ids";
import { AdminPage } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";
import { getAdminAccommodation } from "@/lib/admin/accommodation";
import { requireAdmin } from "@/lib/auth/session";

export const metadata = { title: pl.admin.nav.accommodation };

export default async function Page({
  searchParams,
}: PageProps<"/admin/noclegi">) {
  await requireAdmin();
  const [data, sp] = await Promise.all([getAdminAccommodation(), searchParams]);

  const requested = typeof sp.tab === "string" ? sp.tab : undefined;
  const initialTab: AccommodationTab = ACCOMMODATION_TABS.includes(
    requested as AccommodationTab,
  )
    ? (requested as AccommodationTab)
    : data.places.length === 0
      ? PLACES_TAB
      : ASSIGN_TAB;

  return (
    <AdminPage
      title={pl.admin.nav.accommodation}
      description={pl.admin.accommodation.description}
    >
      <AccommodationTabs data={data} initialTab={initialTab} />
    </AdminPage>
  );
}
