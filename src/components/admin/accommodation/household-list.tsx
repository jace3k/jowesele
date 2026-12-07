"use client";

import { cn } from "cn";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { assignAccommodation } from "@/app/admin/(panel)/noclegi/actions";
import { adminButton, adminControl } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { pl } from "@/content/pl";
import type { AdminHousehold, AdminPlace } from "@/lib/admin/accommodation";
import { formatDayMonth } from "@/lib/dates";

const t = pl.admin.accommodation.households;
const NONE = "__none__";

const filters = ["needs", "unassigned", "issues", "all"] as const;
type Filter = (typeof filters)[number];

const matches = (h: AdminHousehold, filter: Filter) => {
  switch (filter) {
    case "needs":
      return (h.needs && !h.declined) || h.accommodationId !== null;
    case "unassigned":
      return h.issues.includes("unassigned");
    case "issues":
      return h.issues.length > 0;
    case "all":
      return true;
  }
};

const shortDay = (iso: string) => formatDayMonth(new Date(`${iso}T12:00:00Z`));

/** Households with a place picker each; a change saves at once. */
export function HouseholdList({
  households,
  places,
}: {
  households: AdminHousehold[];
  places: AdminPlace[];
}) {
  const [filter, setFilter] = useState<Filter>("needs");
  const visible = households.filter((h) => matches(h, filter));
  const counts = Object.fromEntries(
    filters.map((f) => [f, households.filter((h) => matches(h, f)).length]),
  ) as Record<Filter, number>;

  return (
    <section className="rounded-xl border bg-card shadow-xs">
      <header className="flex flex-col gap-3 border-b px-4 py-3 md:px-5">
        <div className="max-w-prose">
          <h2 className="text-base font-semibold">{t.title}</h2>
          <p className="text-sm text-muted-foreground">
            {places.length === 0 ? t.noPlaces : t.description}
          </p>
        </div>
        <div
          role="group"
          aria-label={t.filtersLabel}
          className="flex flex-wrap gap-2"
        >
          {filters.map((f) => (
            <Button
              key={f}
              type="button"
              size="sm"
              variant={filter === f ? "default" : "outline"}
              aria-pressed={filter === f}
              className={adminButton}
              onClick={() => setFilter(f)}
            >
              {t.filters[f]}
              <span className="tabular-nums opacity-80">{counts[f]}</span>
            </Button>
          ))}
        </div>
      </header>

      {visible.length === 0 ? (
        <p className="px-4 py-10 text-center text-muted-foreground md:px-5">
          {t.empty}
        </p>
      ) : (
        <ul className="divide-y">
          {visible.map((h) => (
            <HouseholdRow key={h.id} household={h} places={places} />
          ))}
        </ul>
      )}
    </section>
  );
}

function HouseholdRow({
  household: h,
  places,
}: {
  household: AdminHousehold;
  places: AdminPlace[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [placeId, setPlaceId] = useOptimistic(h.accommodationId);

  const change = (value: string) => {
    const next = value === NONE ? null : value;
    startTransition(async () => {
      setPlaceId(next);
      const res = await assignAccommodation({
        invitationId: h.id,
        accommodationId: next,
      }).catch(() => ({ ok: false }));
      if (res.ok) {
        toast.success(t.saved);
        router.refresh();
      } else {
        toast.error(t.failed);
      }
    });
  };

  return (
    <li className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center md:px-5">
      <div className="grid min-w-0 flex-1 gap-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium">{h.displayName}</span>
          <span className="text-sm text-muted-foreground">
            {t.people(h.people)}
          </span>
          {h.needs && h.source === "preset" && (
            <span
              className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
              title={t.presetHint}
            >
              {t.preset}
            </span>
          )}
          {h.issues.map((issue) => (
            <span
              key={issue}
              className={cn(
                "rounded-full px-2 py-0.5 text-xs font-medium",
                issue === "unassigned" || issue === "declined"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-amber-500/15 text-amber-800 dark:text-amber-300",
              )}
            >
              {t.issues[issue]}
            </span>
          ))}
        </p>
        {h.guestNames.length > 0 && (
          <p className="truncate text-sm text-muted-foreground">
            {h.guestNames.join(", ")}
          </p>
        )}
        {h.needs && h.nights.length > 0 && (
          <p className="text-sm">{h.nights.map(shortDay).join(", ")}</p>
        )}
      </div>
      <Select
        value={placeId ?? NONE}
        onValueChange={change}
        disabled={pending || (places.length === 0 && !placeId)}
      >
        <SelectTrigger
          aria-label={t.placeFor(h.displayName)}
          className={cn(
            adminControl,
            "w-full min-w-0 *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:truncate sm:w-64",
          )}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE} className="min-h-11 md:min-h-8">
            {t.none}
          </SelectItem>
          {places.map((p) => (
            <SelectItem key={p.id} value={p.id} className="min-h-11 md:min-h-8">
              {p.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </li>
  );
}
