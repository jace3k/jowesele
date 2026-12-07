"use client";

import { SlidersHorizontal, Users } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pl } from "@/content/pl";

const t = pl.admin.events.tabs;

export type EventTab = "wydarzenie" | "goscie";

/**
 * The event page's two tabs. Both panels stay mounted (hidden when inactive)
 * so the form keeps its in-progress values; the active tab lives in `?tab=`.
 */
export function EventTabs({
  initialTab,
  guestsBadge,
  details,
  guests,
}: {
  initialTab: EventTab;
  /** Short summary next to the guests tab label (e.g. "12 gości"). */
  guestsBadge?: string;
  details: ReactNode;
  guests: ReactNode;
}) {
  const [tab, setTab] = useState<EventTab>(initialTab);

  const change = (value: string) => {
    const next = value as EventTab;
    setTab(next);
    const url = new URL(window.location.href);
    if (next === "wydarzenie") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(window.history.state, "", url);
  };

  return (
    <Tabs value={tab} onValueChange={change}>
      <TabsList aria-label={t.label}>
        <TabsTrigger value="wydarzenie">
          <SlidersHorizontal aria-hidden />
          {t.details}
        </TabsTrigger>
        <TabsTrigger value="goscie">
          <Users aria-hidden />
          {t.guests}
          {guestsBadge && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {guestsBadge}
            </span>
          )}
        </TabsTrigger>
      </TabsList>
      <TabsContent
        value="wydarzenie"
        forceMount
        className="data-[state=inactive]:hidden"
      >
        {details}
      </TabsContent>
      <TabsContent
        value="goscie"
        forceMount
        className="data-[state=inactive]:hidden"
      >
        {guests}
      </TabsContent>
    </Tabs>
  );
}
