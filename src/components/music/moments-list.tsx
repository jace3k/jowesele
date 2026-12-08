import { ExternalLink, Gift, Music2 } from "lucide-react";
import { cn } from "cn";
import { guestCard } from "@/components/guest/guest-page";
import { pl } from "@/content/pl";
import type { Moment } from "@/lib/music/queries";

const t = pl.music;

/** The couple's key moments as a numbered timeline (surprises keep their song hidden). */
export function MomentsList({ moments }: { moments: Moment[] }) {
  if (moments.length === 0) return null;
  return (
    <section className="space-y-3" aria-labelledby="moments-title">
      <div className="space-y-1">
        <h2 id="moments-title" className="font-display text-3xl font-semibold">
          {t.momentsTitle}
        </h2>
        <p className="text-lg text-dwor-ink/80">{t.momentsLead}</p>
      </div>
      <ol className={cn(guestCard, "divide-y divide-dwor-gold/30 p-0")}>
        {moments.map((m) => (
          <li key={m.id} className="flex gap-4 px-5 py-4">
            <span
              aria-hidden
              className="mt-1 grid size-10 shrink-0 place-items-center rounded-full bg-dwor-moss text-dwor-cream"
            >
              {m.surprise ? (
                <Gift className="size-5" />
              ) : (
                <Music2 className="size-5" />
              )}
            </span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-sm font-semibold tracking-wide text-dwor-moss uppercase">
                {m.label}
              </p>
              {m.surprise ? (
                <p className="font-display text-xl italic">{t.surprise}</p>
              ) : m.title ? (
                <p className="font-display text-xl leading-snug font-semibold">
                  {m.title}
                  {m.artist && (
                    <span className="font-normal text-dwor-ink/75">
                      {" "}
                      · {m.artist}
                    </span>
                  )}
                </p>
              ) : null}
              {m.note && !m.surprise && (
                <p className="text-base text-dwor-ink/75">{m.note}</p>
              )}
              {m.link && (
                <a
                  href={m.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t.listen(m.title ?? m.label)}
                  className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-full px-1 text-base font-semibold text-dwor-moss underline underline-offset-4 hover:text-dwor-ink focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none"
                >
                  <ExternalLink aria-hidden className="size-4" />
                  {t.listenShort}
                </a>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
