import { AdminPage } from "@/components/admin/admin-page";
import { SeatingPlanner } from "@/components/admin/seating/seating-planner";
import { pl } from "@/content/pl";
import { loadSeatingPlan } from "@/lib/admin/seating";
import { requireAdmin } from "@/lib/auth/session";

export const metadata = { title: pl.admin.nav.tables };

export default async function Page() {
  await requireAdmin();
  const plan = await loadSeatingPlan();
  return (
    <AdminPage
      title={pl.admin.nav.tables}
      description={pl.admin.tables.description}
    >
      <SeatingPlanner initialPlan={plan} />
    </AdminPage>
  );
}
