import { ArrowLeft, Pin } from "lucide-react";
import Link from "next/link";
import { PrintButton } from "@/components/guestbook/print-button";
import { SignatureView } from "@/components/guestbook/signature";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate, formatIsoDay } from "@/lib/dates";
import { getApprovedEntries } from "@/lib/guestbook/queries";

const t = pl.admin.guestbook.keepsakePage;

export const metadata = { title: t.title };

/**
 * Printable keepsake: every approved entry (open capsules included), pinned
 * first, then in the order they were written. Print or "Save as PDF".
 */
export default async function Page() {
  await requireAdmin();
  const [entries, s] = await Promise.all([
    getApprovedEntries("keepsake"),
    db.query.settings.findFirst({
      columns: { coupleNames: true, weddingDate: true },
    }),
  ]);

  return (
    <div className="min-h-full bg-dwor-cream/40 text-dwor-ink print:bg-white">
      <style>{`@page { size: A4; margin: 16mm 14mm; }`}</style>
      <div className="sticky top-0 z-10 border-b border-dwor-gold/40 bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-2">
          <Link
            href="/admin/ksiega-gosci"
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-dwor-moss underline-offset-4 hover:underline"
          >
            <ArrowLeft aria-hidden className="size-5" />
            {t.back}
          </Link>
          <PrintButton label={t.print} />
          <p className="w-full text-sm text-dwor-ink/70">{t.hint}</p>
        </div>
      </div>

      <main className="mx-auto max-w-3xl px-6 py-10 print:max-w-none print:p-0">
        <header className="mb-10 space-y-2 border-b-2 border-double border-dwor-gold pb-8 text-center print:break-after-page print:border-none print:pt-[30vh]">
          <p className="text-sm tracking-[0.3em] text-dwor-moss uppercase">
            {t.title}
          </p>
          <h1 className="font-display text-5xl font-semibold">
            {s?.coupleNames}
          </h1>
          {s && (
            <p className="font-display text-2xl italic">
              {formatIsoDay(s.weddingDate)}
            </p>
          )}
          <p className="pt-2 text-dwor-ink/70">{t.count(entries.length)}</p>
        </header>

        {entries.length === 0 ? (
          <p className="text-center text-lg">{t.empty}</p>
        ) : (
          <ol className="space-y-6 print:columns-2 print:gap-8 print:space-y-0">
            {entries.map((e) => (
              <li
                key={e.id}
                className="break-inside-avoid space-y-3 rounded-2xl border border-dwor-gold/50 bg-white p-6 shadow-sm print:mb-6 print:rounded-none print:border-0 print:border-b print:border-dwor-gold/60 print:p-0 print:pb-5 print:shadow-none"
              >
                {e.pinned && (
                  <Pin
                    aria-label={pl.guestbook.pinned}
                    className="size-4 text-dwor-gold"
                  />
                )}
                {e.prompt && (
                  <p className="text-xs font-semibold tracking-wide text-dwor-moss uppercase">
                    {pl.guestbook.prompts[e.prompt].label}
                  </p>
                )}
                <p className="font-display text-xl leading-relaxed whitespace-pre-line print:text-base">
                  {e.message}
                </p>
                {e.signature && (
                  <SignatureView
                    d={e.signature}
                    name={e.authorName}
                    className="max-w-48"
                  />
                )}
                <p className="flex flex-wrap justify-between gap-2">
                  <span className="font-semibold">— {e.authorName}</span>
                  <span className="text-sm text-dwor-ink/60">
                    {formatDate(e.createdAt)}
                  </span>
                </p>
                {e.coupleReply && (
                  <p className="border-l-2 border-dwor-gold pl-3 text-sm whitespace-pre-line italic">
                    {e.coupleReply}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </main>
    </div>
  );
}
