import type { CSSProperties } from "react";
import { pl } from "@/content/pl";
import { daysUntil, formatIsoDay } from "@/lib/dates";
import { ManorIllustration } from "./manor-illustration";
import "./hero.css";

/** Inline entrance delay (seconds) consumed by hero.css. */
const delay = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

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
    <section className="hm-hero relative isolate flex min-h-svh flex-col overflow-hidden text-dwor-ink">
      <div className="relative z-10 px-6 pt-[clamp(4.5rem,10svh,6.5rem)] text-center">
        <p
          className="hm-in text-sm font-semibold tracking-[0.3em] text-dwor-moss uppercase sm:text-base"
          style={delay(0.1)}
        >
          {pl.home.publicLead}
        </p>

        <h1
          className="hm-in mt-3 font-display text-[clamp(3.5rem,15vw,7rem)] leading-[0.95] font-semibold italic"
          style={delay(0.3)}
        >
          {names ? (
            <>
              {names[0]}
              <span className="mx-[0.2em] text-[0.5em] text-dwor-moss">i</span>
              {names[1]}
            </>
          ) : (
            coupleNames
          )}
        </h1>

        <p className="hm-in mt-5" style={delay(0.55)}>
          <time
            dateTime={weddingDate}
            className="inline-flex min-h-11 items-center rounded-full bg-white/75 px-6 text-base font-semibold tracking-[0.18em] uppercase shadow-sm sm:text-lg"
          >
            {formatIsoDay(weddingDate)}
          </time>
        </p>
        <p
          className="hm-in mt-3 text-base text-dwor-ink/80 sm:text-lg"
          style={delay(0.7)}
        >
          {countdownText(daysUntil(weddingDate))}
        </p>
      </div>

      <div className="relative -mt-8 flex flex-1 flex-col justify-end">
        <ManorIllustration className="hm-scene hm-scene-in block w-full" />
      </div>
    </section>
  );
}
