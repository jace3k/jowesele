import Link from "next/link";
import { db } from "@/db";
import { Hero } from "@/components/home/hero";
import { InvitationEntry } from "@/components/home/invitation-entry";
import { pl } from "@/content/pl";
import { env } from "@/lib/env";
import { readGuestSession } from "@/lib/guest-session";

// TODO(guest-flow): personalized home for invitation sessions (household
// greeting, RSVP status via pl.home.rsvpPending / rsvpDone).
export default async function Page({ searchParams }: PageProps<"/">) {
  const [row, session, params] = await Promise.all([
    db.query.settings.findFirst({
      columns: { coupleNames: true, weddingDate: true },
    }),
    readGuestSession(),
    searchParams,
  ]);

  const coupleNames = row?.coupleNames ?? pl.home.coupleFallback;
  const weddingDate = row?.weddingDate ?? env.WEDDING_DATE ?? "2027-06-19";

  return (
    <div className="bg-dwor-night text-dwor-cream">
      <Hero coupleNames={coupleNames} weddingDate={weddingDate} />
      <InvitationEntry
        hasSession={session?.kind === "invitation"}
        codeError={params.kod === "blad"}
      />
      <footer className="pb-8 text-center">
        <Link
          href="/prywatnosc"
          className="inline-flex min-h-11 items-center text-sm text-dwor-cream/65 underline underline-offset-4 hover:text-dwor-cream"
        >
          {pl.nav.privacy}
        </Link>
      </footer>
    </div>
  );
}
