import { eq } from "drizzle-orm";
import { FileSpreadsheet, Printer } from "lucide-react";
import Link from "next/link";
import { AdminPage } from "@/components/admin/admin-page";
import { adminButton } from "@/components/admin/controls";
import { DjLinkCard } from "@/components/admin/music/dj-link-card";
import { MusicTabs } from "@/components/admin/music/music-tabs";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { getDjSheet } from "@/lib/music/queries";

const t = pl.admin.music;

export const metadata = { title: `${t.tabs.dj} · ${pl.admin.nav.music}` };

export default async function Page() {
  await requireAdmin();
  const [row, sheet] = await Promise.all([
    db.query.settings.findFirst({
      columns: { djShareToken: true },
      where: eq(settings.id, 1),
    }),
    getDjSheet(),
  ]);
  const url = row?.djShareToken
    ? `${env.APP_URL}/dj/${row.djShareToken}`
    : null;

  return (
    <AdminPage title={pl.admin.nav.music} description={t.dj.description}>
      <MusicTabs active="dj" />
      <div className="grid max-w-3xl gap-6">
        <DjLinkCard url={url} />
        <section className="grid gap-4 rounded-xl border bg-card p-4 md:p-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">{t.dj.filesTitle}</h2>
            <p className="text-sm text-muted-foreground">{t.dj.filesHint}</p>
            <p className="text-sm">
              {t.dj.summary(
                sheet.moments.length,
                sheet.mustPlay.length,
                sheet.requests.length,
                sheet.doNotPlay.length,
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className={adminButton}>
              <Link href="/admin/muzyka/druk">
                <Printer aria-hidden />
                {t.print}
              </Link>
            </Button>
            <Button asChild variant="outline" className={adminButton}>
              <a href="/admin/muzyka/eksport.csv" download>
                <FileSpreadsheet aria-hidden />
                {t.export}
              </a>
            </Button>
          </div>
        </section>
      </div>
    </AdminPage>
  );
}
