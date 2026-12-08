import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PrintButton } from "@/components/guestbook/print-button";
import { DjSheet } from "@/components/music/dj-sheet";
import { pl } from "@/content/pl";
import { requireAdmin } from "@/lib/auth/session";
import { getDjSheet } from "@/lib/music/queries";

const t = pl.musicSheet;

export const metadata = { title: t.metaTitle };

/** Printable DJ list (print or "Save as PDF"); approved requests only. */
export default async function Page() {
  await requireAdmin();
  const sheet = await getDjSheet();

  return (
    <div className="min-h-full bg-dwor-cream/40 print:bg-white">
      <style>{`@page { size: A4; margin: 14mm 14mm; }`}</style>
      <div className="sticky top-0 z-10 border-b border-dwor-gold/40 bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-2">
          <Link
            href="/admin/muzyka/dj"
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-dwor-moss underline-offset-4 hover:underline"
          >
            <ArrowLeft aria-hidden className="size-5" />
            {t.back}
          </Link>
          <PrintButton label={t.print} />
          <p className="w-full text-sm text-dwor-ink/70">{t.hint}</p>
        </div>
      </div>
      <main className="bg-white print:bg-transparent">
        <DjSheet sheet={sheet} />
      </main>
    </div>
  );
}
