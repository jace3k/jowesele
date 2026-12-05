import Link from "next/link";
import { db } from "@/db";
import { Hero } from "@/components/home/hero";
import { InvitationEntry } from "@/components/home/invitation-entry";
import { WeddingPlace } from "@/components/home/wedding-place";
import { pl } from "@/content/pl";
import { warsawIsoDay, warsawMidnight } from "@/lib/dates";
import { env } from "@/lib/env";
import { readGuestSession } from "@/lib/guest-session";

/** Every page renders per request (root layout), so this is the request time. */
const requestTime = () => Date.now();

// TODO(guest-flow): personalized home for invitation sessions (household
// greeting, RSVP status via pl.home.rsvpPending / rsvpDone).
export default async function Page({ searchParams }: PageProps<"/">) {
  const now = requestTime();
  const [row, events, session, params] = await Promise.all([
    db.query.settings.findFirst({
      columns: { coupleNames: true, weddingDate: true },
    }),
    db.query.events.findMany({
      columns: { startsAt: true },
      orderBy: (e, { asc }) => asc(e.startsAt),
    }),
    readGuestSession(),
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
      />
      <WeddingPlace />
      <InvitationEntry
        hasSession={session?.kind === "invitation"}
        codeError={params.kod === "blad"}
      />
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
