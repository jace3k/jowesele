"use client";

import { useRef, useState } from "react";
import { pl } from "@/content/pl";
import { GuestDietTiles, HouseholdNote } from "./guest-preferences";
import { Reveal } from "./reveal";
import { useRsvp, type RsvpFormGuest, type Status } from "./rsvp-context";

const SPARKS = 8;

/** Every guest answers every event with `status`. */
const answerAll = (
  guests: RsvpFormGuest[],
  eventIds: string[],
  status: Status,
) =>
  guests.map((g) => ({
    ...g,
    answers: Object.fromEntries(eventIds.map((id) => [id, status])),
  }));

/**
 * The answer on the invitation card: "yes" or "no" for the whole household,
 * saved on tap (for every invited event). After "yes" the guests unfold as
 * diet tiles, with one note for the household. "Yes" stays selected
 * whenever anyone attends anything.
 */
export function RsvpAnswer({ deadline }: { deadline: string | null }) {
  const { open, events, guests, plusOne, pending, message, save } = useRsvp();
  // Bumped on every "yes" to replay the spark animation.
  const [burst, setBurst] = useState(0);
  const tilesRef = useRef<HTMLDivElement>(null);

  const many = guests.length > 1;
  const answers = guests.flatMap((g) => events.map((e) => g.answers[e.id]));
  const choice: Status | null = answers.includes("attending")
    ? "attending"
    : answers.length > 0 && answers.every((a) => a === "declined")
      ? "declined"
      : null;

  function choose(status: Status) {
    if (status === choice) return;
    if (status === "attending") {
      setBurst((b) => b + 1);
      // Once the tiles have unfolded, bring them into view.
      setTimeout(() => {
        const reduced = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        tilesRef.current?.scrollIntoView({
          behavior: reduced ? "auto" : "smooth",
          block: "center",
        });
      }, 450);
    }
    const answered = answerAll(
      guests,
      events.map((e) => e.id),
      status,
    );
    // Declining drops the companion too.
    save(
      "answer",
      status === "declined"
        ? { guests: answered, plusOne: null }
        : {
            guests: answered,
            plusOne: plusOne && {
              ...plusOne,
              answers: Object.fromEntries(events.map((e) => [e.id, status])),
            },
          },
    );
  }

  const quickError =
    message?.source === "answer" && message.kind === "error" ? message : null;

  return (
    <div className="mt-6 sm:mt-7">
      <p
        id="rsvp-question"
        className="text-[0.8rem] font-medium tracking-[0.22em] text-dwor-moss uppercase sm:text-sm"
      >
        {pl.invitation.question(many)}
      </p>
      <div
        role="group"
        aria-labelledby="rsvp-question"
        className="mx-auto mt-3 grid max-w-sm grid-cols-2 gap-2.5"
      >
        <button
          type="button"
          aria-pressed={choice === "attending"}
          disabled={!open}
          data-pending={(pending && choice === "attending") || undefined}
          onClick={() => choose("attending")}
          className="inv-choice"
          data-kind="yes"
        >
          <span className="inv-choice-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
          {pl.invitation.accept(many)}
          {burst > 0 && (
            <span key={burst} className="inv-sparks" aria-hidden="true">
              {Array.from({ length: SPARKS }, (_, i) => (
                <span key={i} style={{ rotate: `${(360 / SPARKS) * i}deg` }} />
              ))}
            </span>
          )}
        </button>
        <button
          type="button"
          aria-pressed={choice === "declined"}
          disabled={!open}
          data-pending={(pending && choice === "declined") || undefined}
          onClick={() => choose("declined")}
          className="inv-choice"
          data-kind="no"
        >
          {pl.invitation.decline(many)}
        </button>
      </div>

      <div aria-live="polite" className="mt-3 text-base text-dwor-ink/80">
        {quickError && (
          <p role="alert" className="font-medium text-[#8a1c12]">
            {quickError.text}
          </p>
        )}
        {!open && <p className="italic">{pl.rsvp.closed}</p>}
        <Reveal show={open && choice === null && !!deadline}>
          <p className="italic">{deadline}</p>
        </Reveal>
        <Reveal show={open && choice === "declined"}>
          <p className="mx-auto max-w-xs italic">
            {pl.invitation.declinedNote(many)}
          </p>
        </Reveal>
      </div>

      <Reveal show={open && choice === "attending"}>
        <div ref={tilesRef}>
          <GuestDietTiles />
        </div>
        <HouseholdNote />
        <p
          aria-live="polite"
          className="mt-6 text-center text-base text-dwor-ink/80"
        >
          {pl.invitation.attendingThanks}
        </p>
      </Reveal>
    </div>
  );
}
