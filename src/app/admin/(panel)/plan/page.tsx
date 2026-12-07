import { CalendarPlus, CalendarRange } from "lucide-react";
import Link from "next/link";
import { AdminPage } from "@/components/admin/admin-page";
import { adminButton } from "@/components/admin/controls";
import { PlanTabs } from "@/components/admin/plan/plan-tabs";
import { CREW_TAB } from "@/components/admin/plan/tab-ids";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";
import { requireAdmin } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { getAdminPlan } from "@/lib/schedule/admin";

const t = pl.admin.plan;

export const metadata = { title: pl.admin.nav.plan };

export default async function Page({ searchParams }: PageProps<"/admin/plan">) {
  await requireAdmin();
  const [plan, sp] = await Promise.all([getAdminPlan(), searchParams]);

  if (plan.events.length === 0) {
    return (
      <AdminPage title={pl.admin.nav.plan} description={t.description}>
        <Frame spacing="lg" dense>
          <FramePanel className="flex flex-col items-center gap-3 py-16 text-center">
            <IconTile variant="soft" size="lg" className="text-primary">
              <CalendarRange aria-hidden />
            </IconTile>
            <p className="text-lg font-medium">{t.noEventsTitle}</p>
            <p className="max-w-sm text-muted-foreground">{t.noEventsBody}</p>
            <Button asChild className={adminButton}>
              <Link href="/admin/wydarzenia/nowe">
                <CalendarPlus aria-hidden />
                {t.noEventsAction}
              </Link>
            </Button>
          </FramePanel>
        </Frame>
      </AdminPage>
    );
  }

  const requested = typeof sp.tab === "string" ? sp.tab : undefined;
  const valid =
    requested === CREW_TAB || plan.events.some((e) => e.slug === requested);
  const initialTab = valid && requested ? requested : plan.events[0]!.slug;

  return (
    <AdminPage title={pl.admin.nav.plan} description={t.description}>
      <PlanTabs
        plan={plan}
        initialTab={initialTab}
        appUrl={env.APP_URL.replace(/\/+$/, "")}
      />
    </AdminPage>
  );
}
