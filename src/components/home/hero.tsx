import { pl } from "@/content/pl";
import { daysUntil, formatIsoDay } from "@/lib/dates";
import { delay, DworekScene } from "./dworek-scene";
import "./dworek.css";

function countdownText(days: number) {
  if (days > 0) return pl.home.countdown(days);
  return days === 0 ? pl.home.weddingToday : pl.home.weddingPast;
}

/** Splits "Ola i Jacek" into both names; null if the format differs. */
function splitNames(names: string): [string, string] | null {
  const parts = names.trim().split(/\s+i\s+/);
  return parts.length === 2 && parts[0] && parts[1]
    ? [parts[0], parts[1]]
    : null;
}

/** Small gold diamond flanking the lead line. */
function Lozenge() {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-1.5 rotate-45 bg-dwor-gold/80"
    />
  );
}

export function Hero({
  coupleNames,
  weddingDate,
}: {
  coupleNames: string;
  /** YYYY-MM-DD */
  weddingDate: string;
}) {
  const names = splitNames(coupleNames);

  return (
    <section className="dw-hero relative isolate flex min-h-svh flex-col overflow-hidden text-dwor-cream">
      <div className="relative z-10 px-6 pt-[clamp(4.5rem,11svh,6rem)] text-center">
        <p
          className="dw-drop flex items-center justify-center gap-4 text-sm font-medium tracking-[0.32em] text-dwor-gold uppercase sm:text-base"
          style={delay(0.6)}
        >
          <Lozenge />
          {pl.home.publicLead}
          <Lozenge />
        </p>

        <h1
          aria-label={coupleNames}
          className="dw-names mt-4 flex flex-col items-center font-display text-[clamp(3.75rem,17vw,7.5rem)] leading-[0.95] font-medium italic sm:flex-row sm:justify-center sm:gap-[0.22em]"
        >
          {names ? (
            <>
              <span aria-hidden="true" className="dw-name" style={delay(0.85)}>
                {names[0]}
              </span>
              <span
                aria-hidden="true"
                className="dw-name my-1 text-[0.42em] text-dwor-gold sm:my-0"
                style={delay(1.15)}
              >
                i
              </span>
              <span aria-hidden="true" className="dw-name" style={delay(1.35)}>
                {names[1]}
              </span>
            </>
          ) : (
            <span aria-hidden="true" className="dw-name" style={delay(0.85)}>
              {coupleNames}
            </span>
          )}
        </h1>

        <p className="dw-up mt-6 sm:mt-7" style={delay(1.8)}>
          <time
            dateTime={weddingDate}
            className="inline-flex min-h-11 items-center rounded-full border border-dwor-gold/35 bg-dwor-night/40 px-6 text-sm tracking-[0.24em] text-dwor-cream uppercase backdrop-blur-sm sm:text-base"
          >
            {formatIsoDay(weddingDate)}
          </time>
        </p>
        <p className="dw-up mt-3 text-base text-dwor-cream/80" style={delay(2)}>
          {countdownText(daysUntil(weddingDate))}
        </p>
      </div>

      <div className="relative -mt-[clamp(3rem,9vw,9rem)] flex flex-1 flex-col justify-end">
        <DworekScene className="dw-scene block w-full" />
        <a
          href="#zaproszenie"
          className="dw-up absolute inset-x-0 bottom-4 mx-auto flex min-h-11 w-fit flex-col items-center gap-2 rounded-md px-4 text-xs tracking-[0.3em] text-dwor-cream/75 uppercase transition-colors hover:text-dwor-cream focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none"
          style={delay(2.6)}
        >
          {pl.home.scrollHint}
          <span
            aria-hidden="true"
            className="dw-scroll-line block h-10 w-px bg-dwor-cream/25"
          />
        </a>
      </div>
    </section>
  );
}
