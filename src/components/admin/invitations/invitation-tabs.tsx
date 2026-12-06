"use client";

import { MessageSquareText, SlidersHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pl } from "@/content/pl";

const t = pl.admin.invitations.tabs;

export type InvitationTab = "zaproszenie" | "odpowiedzi";

/**
 * The edit page's two tabs. Both panels stay mounted (hidden when inactive),
 * so the form keeps its in-progress values and autosave state across
 * switches. The active tab lives in `?tab=` so a refresh or a shared link
 * lands on the same tab.
 */
export function InvitationTabs({
  initialTab,
  answersBadge,
  settings,
  answers,
}: {
  initialTab: InvitationTab;
  /** Short summary next to the answers tab label (e.g. "2/3 będzie"). */
  answersBadge?: string;
  settings: ReactNode;
  answers: ReactNode;
}) {
  const [tab, setTab] = useState<InvitationTab>(initialTab);

  const change = (value: string) => {
    const next = value as InvitationTab;
    setTab(next);
    const url = new URL(window.location.href);
    if (next === "zaproszenie") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(window.history.state, "", url);
  };

  return (
    <Tabs value={tab} onValueChange={change}>
      <TabsList aria-label={t.label}>
        <TabsTrigger value="zaproszenie">
          <SlidersHorizontal aria-hidden />
          {t.settings}
        </TabsTrigger>
        <TabsTrigger value="odpowiedzi">
          <MessageSquareText aria-hidden />
          {t.answers}
          {answersBadge && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {answersBadge}
            </span>
          )}
        </TabsTrigger>
      </TabsList>
      <TabsContent
        value="zaproszenie"
        forceMount
        className="data-[state=inactive]:hidden"
      >
        {settings}
      </TabsContent>
      <TabsContent
        value="odpowiedzi"
        forceMount
        className="data-[state=inactive]:hidden"
      >
        {answers}
      </TabsContent>
    </Tabs>
  );
}
