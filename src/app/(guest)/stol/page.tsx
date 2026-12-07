import { redirect } from "next/navigation";
import { FloorPlan } from "@/components/guest/floor-plan";
import { GuestPage, guestCard } from "@/components/guest/guest-page";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { readGuestSession } from "@/lib/guest-session";
import { getCurrentInvitation } from "@/lib/invitation-access";
import { getGuestSeating, type GuestSeat } from "@/lib/seating/guest-view";

const t = pl.seatPage;

export const metadata = { title: pl.nav.seat };

/**
 * Where the household sits, once the couple publishes seating
 * (`settings.seating_visible`): table, seat numbers, who else is at the table,
 * then the whole hall. The shared table QR sees only the hall plan.
 */
export default async function Page() {
  const invitation = await getCurrentInvitation();
  if (!invitation && (await readGuestSession())?.kind !== "table") {
    redirect("/");
  }

  const settings = await db.query.settings.findFirst({
    columns: { seatingVisible: true },
  });
  if (!settings?.seatingVisible) {
    return (
      <GuestPage title={pl.nav.seat}>
        <p className="text-lg text-dwor-ink/80">{t.hidden}</p>
      </GuestPage>
    );
  }

  const seating = await getGuestSeating(invitation?.guests ?? []);
  const { pieces, tables, household, tableMates } = seating;

  if (pieces.length === 0) {
    return (
      <GuestPage title={pl.nav.seat}>
        <p className="text-lg text-dwor-ink/80">{t.empty}</p>
      </GuestPage>
    );
  }

  // One card per table the household sits at, in seat order.
  const byTable = new Map<string, GuestSeat[]>();
  for (const s of household) {
    if (!s.table) continue;
    const list = byTable.get(s.table.id) ?? [];
    list.push(s);
    byTable.set(s.table.id, list);
  }
  for (const list of byTable.values()) {
    list.sort((a, b) => (a.seatNumber ?? 0) - (b.seatNumber ?? 0));
  }
  // Who declined every event is not coming, so "no seat yet" would mislead.
  const declined = new Set(
    (invitation?.guests ?? [])
      .filter(
        (g) =>
          g.rsvps.length > 0 && g.rsvps.every((r) => r.status === "declined"),
      )
      .map((g) => g.id),
  );
  const unseated = household.filter(
    (s) => !s.table && !declined.has(s.guestId),
  );
  const yours = new Set(household.flatMap((s) => s.chairKey ?? []));

  return (
    <GuestPage title={pl.nav.seat}>
      {!invitation && <p className="text-lg text-dwor-ink/80">{t.tableOnly}</p>}
      {invitation && byTable.size === 0 && (
        <p className="text-lg text-dwor-ink/80">{t.noSeats}</p>
      )}

      {[...byTable].map(([tableId, seats]) => {
        const table = seats[0]!.table!;
        const mates = tableMates.get(tableId) ?? [];
        return (
          <section
            key={tableId}
            aria-labelledby={`stol-${tableId}`}
            className={`${guestCard} space-y-4`}
          >
            <h2
              id={`stol-${tableId}`}
              className="font-display text-4xl leading-tight font-semibold"
            >
              {t.table(table.number, table.name)}
            </h2>
            <ul className="space-y-1 text-lg">
              {seats.map((s) => (
                <li key={s.guestId}>
                  <span className="font-semibold">{s.name}</span>
                  {s.seatNumber != null && (
                    <span className="text-dwor-ink/80">
                      {" "}
                      · {t.seat(s.seatNumber)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <FloorPlan
              pieces={pieces}
              tables={tables}
              yours={yours}
              focus={new Set([tableId])}
              label={t.planLabel}
              className="mx-auto max-h-80"
            />
            {mates.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold tracking-[0.18em] text-dwor-moss uppercase">
                  {t.tableMates}
                </h3>
                <p className="mt-1 text-base text-dwor-ink/80">
                  {mates.join(", ")}
                </p>
              </div>
            )}
          </section>
        );
      })}

      {unseated.length > 0 && byTable.size > 0 && (
        <ul className="space-y-1 text-lg">
          {unseated.map((s) => (
            <li key={s.guestId}>
              <span className="font-semibold">{s.name}</span>
              <span className="text-dwor-ink/80"> · {t.noSeat}</span>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="plan-sali" className="space-y-3">
        <h2 id="plan-sali" className="font-display text-2xl font-semibold">
          {t.planTitle}
        </h2>
        <div className={guestCard}>
          <FloorPlan
            pieces={pieces}
            tables={tables}
            yours={yours}
            label={yours.size > 0 ? t.planLabel : t.planLabelAll}
          />
        </div>
        {yours.size > 0 && (
          <p className="flex items-center gap-2 text-base text-dwor-ink/80">
            <span
              aria-hidden
              className="inline-block size-4 rounded-full bg-dwor-forest"
            />
            {t.legendYours}
          </p>
        )}
      </section>
    </GuestPage>
  );
}
