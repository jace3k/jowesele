import { pl } from "@/content/pl";
import { daysUntil, formatIsoDay } from "@/lib/dates";
import {
  CornerRosette,
  delay,
  Meadow,
  NamesMedallion,
  PetalShower,
} from "./papercut";
import "./papercut.css";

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
  const nameSize =
    "text-[clamp(4.25rem,21vw,6.5rem)] sm:text-[clamp(5rem,11vw,9.5rem)]";

  return (
    <section className="pc-hero relative isolate flex min-h-[max(40rem,calc(100svh-3.85rem))] flex-col overflow-hidden text-white">
      <CornerRosette
        palette="magenta"
        d={0.05}
        className="absolute -top-[clamp(4rem,9vw,8rem)] -left-[clamp(4rem,9vw,8rem)] size-[clamp(11rem,26vw,24rem)]"
      />
      <CornerRosette
        palette="saffron"
        d={0.25}
        className="absolute -top-[clamp(4rem,9vw,8rem)] -right-[clamp(4rem,9vw,8rem)] size-[clamp(11rem,26vw,24rem)]"
      />
      <PetalShower />

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pt-24 pb-[clamp(15rem,38svh,22rem)] text-center sm:pt-28">
        <p
          className="pc-drop text-lg font-medium text-wyc-saffron sm:text-2xl"
          style={delay(0.5)}
        >
          {pl.home.publicLead}
        </p>

        <h1
          aria-label={coupleNames}
          className={`mt-3 flex flex-col items-center font-display leading-[0.95] sm:flex-row sm:gap-[0.18em] ${nameSize}`}
        >
          {names ? (
            <>
              <span
                aria-hidden="true"
                className="pc-name pc-from-left"
                style={delay(0.75)}
              >
                {names[0]}
              </span>
              <span
                aria-hidden="true"
                className="pc-medallion relative my-1 inline-grid size-[0.78em] place-items-center sm:my-0 sm:translate-y-[0.06em]"
                style={delay(1.0)}
              >
                <NamesMedallion />
                <span className="absolute inset-0 grid place-items-center pb-[0.05em] text-[0.4em] text-wyc-saffron">
                  i
                </span>
              </span>
              <span
                aria-hidden="true"
                className="pc-name pc-from-right"
                style={delay(1.15)}
              >
                {names[1]}
              </span>
            </>
          ) : (
            <span
              aria-hidden="true"
              className="pc-name pc-from-left"
              style={delay(0.75)}
            >
              {coupleNames}
            </span>
          )}
        </h1>

        <p
          className="pc-up mt-7 font-display text-2xl sm:mt-9 sm:text-4xl"
          style={delay(1.5)}
        >
          <time dateTime={weddingDate}>{formatIsoDay(weddingDate)}</time>
        </p>
        <p
          className="pc-up mt-3 text-base text-white/90 sm:text-xl"
          style={delay(1.7)}
        >
          {countdownText(daysUntil(weddingDate))}
        </p>
      </div>

      {/* -bottom-px hides a sub-pixel seam between the paper edge and the page. */}
      <Meadow className="pointer-events-none absolute inset-x-0 -bottom-px h-[clamp(15rem,38svh,22rem)] w-full" />
    </section>
  );
}
