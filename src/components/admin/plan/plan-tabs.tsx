"use client";

import { CalendarClock, Users } from "lucide-react";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pl } from "@/content/pl";
import type { AdminPlan } from "@/lib/schedule/admin";
import { CrewList } from "./crew-list";
import { ScheduleList } from "./schedule-list";
import { CREW_TAB } from "./tab-ids";

const t = pl.admin.plan;

/**
 * One tab per event plus "Ekipa". Panels stay mounted (hidden when
 * inactive); the active tab lives in `?tab=` (event slug or "ekipa").
 */
export function PlanTabs({
  plan,
  initialTab,
  appUrl,
}: {
  plan: AdminPlan;
  initialTab: string;
  appUrl: string;
}) {
  const first = plan.events[0]?.slug ?? CREW_TAB;
  const [tab, setTab] = useState(initialTab);

  const change = (next: string) => {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === first) url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(window.history.state, "", url);
  };

  const crewOptions = plan.crew.map(({ id, name, role }) => ({
    id,
    name,
    role,
  }));

  return (
    <Tabs value={tab} onValueChange={change}>
      <TabsList aria-label={t.tabsLabel}>
        {plan.events.map((e) => (
          <TabsTrigger key={e.id} value={e.slug}>
            <CalendarClock aria-hidden />
            {e.name}
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {e.items.length}
            </span>
          </TabsTrigger>
        ))}
        <TabsTrigger value={CREW_TAB}>
          <Users aria-hidden />
          {t.crewTab}
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
            {plan.crew.length}
          </span>
        </TabsTrigger>
      </TabsList>
      {plan.events.map((e) => (
        <TabsContent
          key={e.id}
          value={e.slug}
          forceMount
          className="data-[state=inactive]:hidden"
        >
          <ScheduleList event={e} crew={crewOptions} />
        </TabsContent>
      ))}
      <TabsContent
        value={CREW_TAB}
        forceMount
        className="data-[state=inactive]:hidden"
      >
        <CrewList crew={plan.crew} appUrl={appUrl} />
      </TabsContent>
    </Tabs>
  );
}
