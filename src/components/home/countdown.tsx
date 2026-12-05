"use client";

import { useEffect, useState } from "react";
import { pl } from "@/content/pl";
import { plural } from "@/lib/plural";

const UNITS = ["days", "hours", "minutes", "seconds"] as const;
type Unit = (typeof UNITS)[number];

const DAY_MS = 86_400_000;

function split(ms: number): Record<Unit, number> {
  const t = Math.floor(ms / 1000);
  return {
    days: Math.floor(t / 86_400),
    hours: Math.floor(t / 3600) % 24,
    minutes: Math.floor(t / 60) % 60,
    seconds: t % 60,
  };
}

/**
 * Live countdown to `target` (epoch ms) as four tiles, ticking every second.
 * `serverNow` makes the server markup and the first client render identical.
 * Screen readers get one static sentence instead of the ticking tiles.
 */
export function Countdown({
  target,
  serverNow,
}: {
  target: number;
  serverNow: number;
}) {
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    let timer = 0;
    const tick = () => {
      setNow(Date.now());
      timer = window.setTimeout(tick, 1000 - (Date.now() % 1000));
    };
    timer = window.setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, []);

  const remaining = target - now;
  if (remaining <= 0) {
    return (
      <p className="inline-flex min-h-11 items-center rounded-full bg-dwor-ink/55 px-6 text-lg font-medium text-white backdrop-blur-sm">
        {remaining > -DAY_MS ? pl.home.weddingToday : pl.home.weddingPast}
      </p>
    );
  }

  const parts = split(remaining);

  return (
    <div>
      <p className="sr-only">{pl.home.countdown(parts.days)}</p>
      <ol aria-hidden="true" className="flex justify-center gap-2 sm:gap-3">
        {UNITS.map((unit) => (
          <li
            key={unit}
            className="flex w-[4.6rem] flex-col items-center rounded-2xl bg-dwor-ink/60 px-1 pt-2.5 pb-2 text-white shadow-lg backdrop-blur-sm sm:w-24 sm:pt-3"
          >
            <span className="font-display text-[2.5rem] leading-none font-semibold tabular-nums sm:text-5xl">
              {String(parts[unit]).padStart(2, "0")}
            </span>
            <span className="mt-1.5 text-xs font-medium tracking-[0.08em] text-white/90 uppercase sm:text-sm">
              {plural(parts[unit], pl.home.countdownUnits[unit])}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
