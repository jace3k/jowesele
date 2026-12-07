import { pl } from "@/content/pl";
import type { AdminAccommodation } from "@/lib/admin/accommodation";

const s = pl.admin.accommodation.stats;

/** Four headline figures above the nights table. */
export function StatsStrip({
  totals,
}: {
  totals: AdminAccommodation["totals"];
}) {
  const items = [
    { label: s.households, value: totals.householdsNeeding },
    { label: s.people, value: totals.peopleNeeding },
    {
      label: s.unassigned,
      value: totals.unassigned,
      warn: totals.unassigned > 0,
    },
    { label: s.preset, value: totals.presetOnly, hint: s.presetHint },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border bg-card px-4 py-3 shadow-xs"
        >
          <dt className="text-sm text-muted-foreground">{item.label}</dt>
          <dd
            className={
              item.warn
                ? "text-2xl font-semibold text-destructive tabular-nums"
                : "text-2xl font-semibold tabular-nums"
            }
          >
            {item.value}
          </dd>
          {item.hint && (
            <dd className="text-xs text-muted-foreground">{item.hint}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}
