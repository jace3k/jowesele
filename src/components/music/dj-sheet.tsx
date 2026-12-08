import type { ReactNode } from "react";
import { pl } from "@/content/pl";
import { formatDateTime, formatIsoDay } from "@/lib/dates";
import type { DjSheet as Sheet, SheetSong } from "@/lib/music/queries";

const t = pl.musicSheet;

/**
 * The DJ list: key moments, must-play, guest requests by votes and
 * do-not-play. Shared by the admin printout and the read-only /dj link, and
 * laid out to print well in black and white.
 */
export function DjSheet({ sheet }: { sheet: Sheet }) {
  return (
    <article className="mx-auto max-w-3xl space-y-10 px-5 py-10 text-dwor-ink print:max-w-none print:space-y-6 print:p-0">
      <header className="space-y-1 border-b-2 border-double border-dwor-gold pb-6 text-center print:pb-3">
        <p className="text-sm tracking-[0.3em] text-dwor-moss uppercase">
          {t.title}
        </p>
        <h1 className="font-display text-4xl font-semibold print:text-3xl">
          {sheet.coupleNames}
        </h1>
        {sheet.weddingDate && (
          <p className="font-display text-xl italic">
            {formatIsoDay(sheet.weddingDate)}
          </p>
        )}
        <p className="pt-1 text-sm text-dwor-ink/70">
          {t.updated(formatDateTime(new Date()))}
        </p>
      </header>

      <Section title={t.moments}>
        {sheet.moments.length === 0 ? (
          <None />
        ) : (
          <ol className="divide-y divide-dwor-ink/15">
            {sheet.moments.map((m, i) => (
              <li
                key={m.id}
                className="grid break-inside-avoid gap-x-4 gap-y-0.5 py-2.5 sm:grid-cols-[12rem_1fr]"
              >
                <p className="font-semibold">
                  {i + 1}. {m.label}
                </p>
                <div>
                  <p className={m.title ? "" : "text-dwor-ink/60 italic"}>
                    {m.title ? (
                      <>
                        <span className="font-semibold">{m.title}</span>
                        {m.artist && ` · ${m.artist}`}
                      </>
                    ) : (
                      t.noSong
                    )}
                  </p>
                  {(m.note || m.surprise) && (
                    <p className="text-sm text-dwor-ink/75">
                      {[m.note, m.surprise ? t.surprise : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  <LinkLine href={m.link} />
                </div>
              </li>
            ))}
          </ol>
        )}
      </Section>

      <Section title={t.mustPlay}>
        <SongRows songs={sheet.mustPlay} />
      </Section>

      <Section title={t.requests} hint={t.requestsHint}>
        <SongRows songs={sheet.requests} numbered showVotes />
      </Section>

      <Section title={t.doNotPlay}>
        <SongRows songs={sheet.doNotPlay} />
      </Section>
    </article>
  );
}

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-dwor-gold/60 pb-1">
        <h2 className="font-display text-2xl font-semibold">{title}</h2>
        {hint && <p className="text-sm text-dwor-ink/70">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function None() {
  return <p className="text-dwor-ink/70">{t.none}</p>;
}

/** Plain text URL (useful on paper) that is also a link on screen. */
function LinkLine({ href }: { href: string | null }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center text-sm break-all text-dwor-moss underline underline-offset-2 print:min-h-0 print:text-xs print:text-dwor-ink print:no-underline"
    >
      {href.replace(/^https:\/\/(www\.)?/, "")}
    </a>
  );
}

function SongRows({
  songs,
  numbered,
  showVotes,
}: {
  songs: SheetSong[];
  numbered?: boolean;
  showVotes?: boolean;
}) {
  if (songs.length === 0) return <None />;
  return (
    <ol className="divide-y divide-dwor-ink/15">
      {songs.map((s, i) => {
        const status = t.status[s.djStatus];
        return (
          <li key={s.id} className="flex break-inside-avoid gap-3 py-2.5">
            {numbered && (
              <span className="w-7 shrink-0 text-right text-dwor-ink/60 tabular-nums">
                {i + 1}.
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="break-words">
                <span className="font-semibold">{s.title}</span>
                {s.artist && ` · ${s.artist}`}
                {status && (
                  <span className="ml-2 rounded border border-dwor-ink/30 px-1.5 text-xs tracking-wide uppercase">
                    {status}
                  </span>
                )}
              </p>
              {s.requester && (
                <p className="text-sm text-dwor-ink/70">
                  {t.from(s.requester)}
                </p>
              )}
              {s.dedication && (
                <p className="text-sm break-words whitespace-pre-line italic">
                  „{s.dedication}”
                </p>
              )}
              <LinkLine href={s.link} />
            </div>
            {showVotes && (
              <span className="shrink-0 text-sm font-semibold whitespace-nowrap tabular-nums">
                {t.votes(s.votes)}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
