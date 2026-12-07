"use client";

import { BedDouble, Building2 } from "lucide-react";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pl } from "@/content/pl";
import type { AdminAccommodation } from "@/lib/admin/accommodation";
import { HouseholdList } from "./household-list";
import { NightsTable } from "./nights-table";
import { PlaceList } from "./place-list";
import { StatsStrip } from "./stats-strip";
import { ASSIGN_TAB, type AccommodationTab, PLACES_TAB } from "./tab-ids";

const t = pl.admin.accommodation;

const count = (n: number) => (
  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
    {n}
  </span>
);

/**
 * "Przydział" (demand by night + household assignment) and "Obiekty" (the
 * places). Panels stay mounted; the active tab lives in `?tab=`.
 */
export function AccommodationTabs({
  data,
  initialTab,
}: {
  data: AdminAccommodation;
  initialTab: AccommodationTab;
}) {
  const [tab, setTab] = useState<string>(initialTab);

  const change = (next: string) => {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === ASSIGN_TAB) url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(window.history.state, "", url);
  };

  return (
    <Tabs value={tab} onValueChange={change}>
      <TabsList aria-label={t.tabsLabel}>
        <TabsTrigger value={ASSIGN_TAB}>
          <BedDouble aria-hidden />
          {t.assignTab}
          {data.totals.unassigned > 0 && count(data.totals.unassigned)}
        </TabsTrigger>
        <TabsTrigger value={PLACES_TAB}>
          <Building2 aria-hidden />
          {t.placesTab}
          {count(data.places.length)}
        </TabsTrigger>
      </TabsList>
      <TabsContent
        value={ASSIGN_TAB}
        forceMount
        className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 data-[state=inactive]:hidden"
      >
        <StatsStrip totals={data.totals} />
        <NightsTable nights={data.nights} places={data.places} />
        <HouseholdList households={data.households} places={data.places} />
      </TabsContent>
      <TabsContent
        value={PLACES_TAB}
        forceMount
        className="data-[state=inactive]:hidden"
      >
        <PlaceList places={data.places} />
      </TabsContent>
    </Tabs>
  );
}
