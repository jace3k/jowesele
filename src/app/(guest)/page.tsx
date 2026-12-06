import Link from "next/link";
import { db } from "@/db";
import { Hero } from "@/components/home/hero";
import { WeddingPlace } from "@/components/home/wedding-place";
import { pl } from "@/content/pl";
import { warsawIsoDay, warsawMidnight } from "@/lib/dates";
import { env } from "@/lib/env";
import { getCurrentInvitation } from "@/lib/invitation-access";

/** Every page renders per request (root layout), so this is the request time. */
const requestTime = () => Date.now();

export default async function Page({ searchParams }: PageProps<"/">) {
  const now = requestTime();
  const [row, events, invitation, params] = await Promise.all([
    db.query.settings.findFirst({
      columns: { coupleNames: true, weddingDate: true },
    }),
    db.query.events.findMany({
      columns: {
        id: true,
        name: true,
        startsAt: true,
        venueName: true,
        address: true,
        mapUrl: true,
      },
      orderBy: (e, { asc }) => [asc(e.startsAt), asc(e.sortOrder)],
    }),
    getCurrentInvitation(),
    searchParams,
  ]);

  const coupleNames = row?.coupleNames ?? pl.home.coupleFallback;
  const weddingDate = row?.weddingDate ?? env.WEDDING_DATE ?? "2027-09-04";
  // Count down to the first event of the wedding day (the ceremony), or to
  // the start of the day if none is set up yet.
  const ceremony = events.find(
    (e) => warsawIsoDay(e.startsAt) === weddingDate,
  )?.startsAt;
  const countdownTarget = (ceremony ?? warsawMidnight(weddingDate)).getTime();

  return (
    <div className="bg-background text-dwor-ink">
      <Hero
        coupleNames={coupleNames}
        weddingDate={weddingDate}
        countdownTarget={countdownTarget}
        now={now}
        hasSession={invitation !== null}
        openCode={params.kod === "nowe"}
        codeError={
          params.kod === "blad"
            ? "invalid"
            : params.kod === "limit"
              ? "limited"
              : null
        }
      />
      <WeddingPlace events={events} />
      <footer className="pb-8 text-center">
        <Link
          href="/prywatnosc"
          className="inline-flex min-h-11 items-center text-sm text-dwor-ink/75 underline underline-offset-4 hover:text-dwor-ink"
        >
          {pl.nav.privacy}
        </Link>
      </footer>
    </div>
  );
}
