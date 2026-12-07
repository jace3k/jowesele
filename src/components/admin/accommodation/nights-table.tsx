import { cn } from "cn";
import { pl } from "@/content/pl";
import type { AdminPlace, NightRow } from "@/lib/admin/accommodation";
import { formatDayMonth, formatWeekday } from "@/lib/dates";

const t = pl.admin.accommodation.nights;

const noon = (iso: string) => new Date(`${iso}T12:00:00Z`);
const nextDay = (iso: string) =>
  new Date(Date.parse(`${iso}T12:00:00Z`) + 86_400_000);

/** "piątek, 4 września → sobota" */
const nightLabel = (iso: string) =>
  t.nightLabel(
    `${formatWeekday(noon(iso))}, ${formatDayMonth(noon(iso))}`,
    formatWeekday(nextDay(iso)),
  );

/** People needing a bed per night: in total, per place (vs. capacity), unassigned. */
export function NightsTable({
  nights,
  places,
}: {
  nights: NightRow[];
  places: AdminPlace[];
}) {
  return (
    <section className="rounded-xl border bg-card shadow-xs">
      <header className="border-b px-4 py-3 md:px-5">
        <h2 className="text-base font-semibold">{t.title}</h2>
        <p className="max-w-prose text-sm text-muted-foreground">
          {t.description}
        </p>
      </header>
      {nights.length === 0 ? (
        <p className="px-4 py-10 text-center text-muted-foreground md:px-5">
          {t.empty}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-max text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th scope="col" className="px-4 py-2 font-medium md:px-5">
                  {t.night}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {t.total}
                </th>
                {places.map((p) => (
                  <th
                    key={p.id}
                    scope="col"
                    className="max-w-48 truncate px-3 py-2 text-right font-medium"
                    title={p.name}
                  >
                    {p.name}
                  </th>
                ))}
                <th
                  scope="col"
                  className="px-4 py-2 text-right font-medium md:px-5"
                >
                  {t.unassigned}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {nights.map((n) => (
                <tr key={n.night}>
                  <th
                    scope="row"
                    className="px-4 py-2.5 text-left font-medium first-letter:uppercase md:px-5"
                  >
                    {nightLabel(n.night)}
                  </th>
                  <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                    {n.people}
                  </td>
                  {places.map((p) => {
                    const used = n.byPlace[p.id] ?? 0;
                    const over =
                      p.capacity !== null && used > p.capacity
                        ? used - p.capacity
                        : 0;
                    return (
                      <td
                        key={p.id}
                        className="px-3 py-2.5 text-right tabular-nums"
                      >
                        <span
                          className={cn(
                            over > 0 && "font-semibold text-destructive",
                          )}
                        >
                          {used}
                        </span>
                        {p.capacity !== null && (
                          <span className="text-muted-foreground">
                            {" "}
                            {t.capacity(p.capacity)}
                          </span>
                        )}
                        {over > 0 && (
                          <span className="block text-xs font-medium text-destructive">
                            {t.over(over)}
                          </span>
                        )}
                      </td>
                    );
                  })}
                  <td
                    className={cn(
                      "px-4 py-2.5 text-right tabular-nums md:px-5",
                      n.unassigned > 0
                        ? "font-semibold text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    {n.unassigned}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
