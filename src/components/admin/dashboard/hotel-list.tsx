import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { pl } from "@/content/pl";
import type { DashboardData } from "@/lib/admin/dashboard";
import { formatDayMonth } from "@/lib/dates";
import { DashboardEmpty, DashboardSection } from "./dashboard-section";

const t = pl.admin.dashboard.hotel;

const shortDay = (iso: string) => formatDayMonth(new Date(`${iso}T12:00:00Z`));

/** Households that need a bed, with the same figures as /admin/noclegi. */
export function HotelList({ hotel }: { hotel: DashboardData["hotel"] }) {
  const placeName = new Map(hotel.places.map((p) => [p.id, p.name]));
  return (
    <DashboardSection
      id="hotel"
      title={t.title}
      summary={t.summary(
        hotel.totals.householdsNeeding,
        hotel.totals.peopleNeeding,
      )}
      action={
        <Link
          href="/admin/noclegi"
          className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          {t.manage}
        </Link>
      }
    >
      {hotel.households.length === 0 ? (
        <DashboardEmpty>{t.empty}</DashboardEmpty>
      ) : (
        <ul className="divide-y">
          {hotel.households.map((h) => {
            const place = h.accommodationId
              ? placeName.get(h.accommodationId)
              : null;
            return (
              <li key={h.id}>
                <Link
                  href="/admin/noclegi"
                  className="flex min-h-12 flex-col gap-1 px-4 py-2.5 transition-colors hover:bg-muted/60 sm:flex-row sm:items-center sm:gap-4 md:px-5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{h.displayName}</span>
                    <span className="block text-sm text-muted-foreground">
                      {t.people(h.people)}
                      {h.nights.length > 0 &&
                        ` · ${h.nights.map(shortDay).join(", ")}`}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5">
                    {h.source === "preset" && (
                      <Badge variant="outline">{t.preset}</Badge>
                    )}
                    {h.issues.includes("noNights") && (
                      <Badge variant="outline">{t.noNights}</Badge>
                    )}
                    {place ? (
                      <span className="text-sm">{place}</span>
                    ) : (
                      <Badge variant="destructive">{t.unassigned}</Badge>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </DashboardSection>
  );
}
