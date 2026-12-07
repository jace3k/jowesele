import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { CrewTimeline } from "@/components/plan/crew-timeline";
import { pl } from "@/content/pl";
import { clientIp, consume } from "@/lib/rate-limit";
import { getCrewView } from "@/lib/schedule/crew-view";
import { isWellFormedCrewToken } from "@/lib/tokens";

const t = pl.crewPage;

export const metadata: Metadata = {
  title: t.metaTitle,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * /ekipa/[token] — a helper's personal, read-only day plan. The link is the
 * key (no cookie, no login). Outside (guest): works before the guest site
 * launches. Malformed tokens are rejected before any lookup; lookups are
 * rate-limited per IP.
 */
export default async function Page({ params }: PageProps<"/ekipa/[token]">) {
  const { token } = await params;
  if (!isWellFormedCrewToken(token)) notFound();

  const limit = await consume("crewLookup", clientIp(await headers()));
  if (!limit.ok) {
    return (
      <Shell>
        <div className="mx-auto max-w-md space-y-3 px-4 pt-20 text-center">
          <h1 className="font-display text-3xl font-semibold">
            {t.limitedTitle}
          </h1>
          <p className="text-dwor-cream/80">{t.limitedBody}</p>
        </div>
      </Shell>
    );
  }

  const view = await getCrewView(token);
  if (!view) notFound();

  return (
    <Shell>
      <CrewTimeline view={view} />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex-1 bg-dwor-night text-dwor-cream">{children}</main>
  );
}
