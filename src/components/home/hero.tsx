import Image from "next/image";
import type { CSSProperties } from "react";
import dworekHero from "@/assets/dworek-hero.webp";
import { pl } from "@/content/pl";
import { formatIsoDay } from "@/lib/dates";
import { Countdown } from "./countdown";
import { InvitationDialog } from "./invitation-dialog";
import "./hero.css";

/** Inline entrance delay (seconds) consumed by hero.css. */
const delay = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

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
  countdownTarget,
  now,
  hasSession,
  openCode,
  codeError,
}: {
  coupleNames: string;
  /** YYYY-MM-DD */
  weddingDate: string;
  /** Epoch ms the countdown runs to (the ceremony start). */
  countdownTarget: number;
  /** Request time (epoch ms), the countdown's server-rendered value. */
  now: number;
  /** A valid invitation session: the button links to the invitation page. */
  hasSession: boolean;
  /** Just left an invitation (?kod=nowe): the code dialog opens at once. */
  openCode: boolean;
  /** Set when a QR link failed: the code dialog opens with this message. */
  codeError: "invalid" | "limited" | null;
}) {
  const names = splitNames(coupleNames);

  return (
    <section className="hm-hero relative isolate flex min-h-svh flex-col overflow-hidden text-white">
      {/* On phones the picture starts lower so the whole manor fits the width;
          the sky colour fills the space above it. */}
      <div className="absolute inset-x-0 top-[22svh] bottom-0 -z-10 sm:top-0">
        <Image
          src={dworekHero}
          alt=""
          fill
          preload
          placeholder="blur"
          sizes="(max-width: 640px) 260vw, 100vw"
          className="hm-photo-in object-cover object-bottom"
        />
        <div className="hm-blend absolute inset-0" />
      </div>
      <div className="hm-shade absolute inset-0 -z-10" />

      <div className="hm-text-shadow relative z-10 px-6 pt-[clamp(4.5rem,10svh,6.5rem)] text-center">
        <p
          className="hm-in text-sm font-semibold tracking-[0.3em] text-white uppercase sm:text-base"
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
              <span className="mx-[0.2em] text-[0.5em]">i</span>
              {names[1]}
            </>
          ) : (
            coupleNames
          )}
        </h1>

        <p className="hm-in mt-5" style={delay(0.55)}>
          <time
            dateTime={weddingDate}
            className="inline-flex min-h-11 items-center rounded-full bg-white/90 px-6 text-base font-semibold tracking-[0.18em] text-dwor-ink uppercase shadow-sm [text-shadow:none] sm:text-lg"
          >
            {formatIsoDay(weddingDate)}
          </time>
        </p>
        <div className="hm-in mt-5 [text-shadow:none]" style={delay(0.7)}>
          <Countdown target={countdownTarget} serverNow={now} />
        </div>
        <div className="hm-in mt-7 [text-shadow:none]" style={delay(0.85)}>
          <InvitationDialog
            hasSession={hasSession}
            autoOpen={openCode}
            initialError={codeError}
          />
        </div>
      </div>
    </section>
  );
}
