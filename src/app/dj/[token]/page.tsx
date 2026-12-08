import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { DjSheet } from "@/components/music/dj-sheet";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { getDjSheet } from "@/lib/music/queries";
import { clientIp, consume } from "@/lib/rate-limit";
import { isWellFormedCrewToken } from "@/lib/tokens";

const t = pl.musicSheet;

export const metadata: Metadata = {
  title: t.metaTitle,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * /dj/[token] — the read-only DJ list. The link is the key (no cookie, no
 * login; settings.dj_share_token, regenerate or turn off to revoke). Outside
 * (guest), so it works before the guest site launches. Malformed tokens are
 * rejected before any lookup; lookups are rate-limited per IP.
 */
export default async function Page({ params }: PageProps<"/dj/[token]">) {
  const { token } = await params;
  if (!isWellFormedCrewToken(token)) notFound();

  const limit = await consume("djLookup", clientIp(await headers()));
  if (!limit.ok) {
    return (
      <main className="flex-1 bg-dwor-night text-dwor-cream">
        <div className="mx-auto max-w-md space-y-3 px-4 pt-20 text-center">
          <h1 className="font-display text-3xl font-semibold">
            {t.limitedTitle}
          </h1>
          <p className="text-dwor-cream/80">{t.limitedBody}</p>
        </div>
      </main>
    );
  }

  const row = await db.query.settings.findFirst({
    columns: { id: true },
    where: and(eq(settings.id, 1), eq(settings.djShareToken, token)),
  });
  if (!row) notFound();

  const sheet = await getDjSheet();
  return (
    <main className="flex-1 bg-dwor-cream/40 print:bg-white">
      <p className="bg-dwor-night px-4 py-2 text-center text-sm text-dwor-cream print:hidden">
        {t.readOnly}
      </p>
      <div className="bg-white print:bg-transparent">
        <DjSheet sheet={sheet} />
      </div>
    </main>
  );
}
