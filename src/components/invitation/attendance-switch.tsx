"use client";

import { useState } from "react";
import { pl } from "@/content/pl";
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
 * The one-tap answer on the invitation card: on = the whole household comes
 * to every invited event, off (after an answer) = nobody comes. Finer answers
 * live in the detailed form below; the switch shows "on" whenever anyone
 * attends anything.
 */
export function AttendanceSwitch({ deadline }: { deadline: string | null }) {
  const { open, events, guests, pending, message, save } = useRsvp();
  // Bumped on every switch-on to replay the spark animation.
  const [burst, setBurst] = useState(0);

  const many = guests.length > 1;
  const answers = guests.flatMap((g) => events.map((e) => g.answers[e.id]));
  const on = answers.includes("attending");
  const declined =
    !on && answers.length > 0 && answers.every((a) => a === "declined");
  const eventIds = events.map((e) => e.id);

  function set(status: Status) {
    if (status === "attending") setBurst((b) => b + 1);
    save("quick", answerAll(guests, eventIds, status));
  }

  const quickError =
    message?.source === "quick" && message.kind === "error" ? message : null;

  return (
    <div className="mt-6 flex flex-col items-center sm:mt-7">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={pl.invitation.attendLabel(many)}
        aria-describedby="attend-status"
        disabled={!open}
        data-on={on || undefined}
        data-pending={pending || undefined}
        onClick={() => set(on ? "declined" : "attending")}
        className="inv-switch"
      >
        <span className="inv-switch-labels" aria-hidden="true">
          <span className="inv-switch-label" data-show={!on || undefined}>
            {pl.invitation.attendLabel(many)}
          </span>
          <span className="inv-switch-label" data-show={on || undefined}>
            {pl.invitation.attendingLabel(many)}
          </span>
        </span>
        <span className="inv-switch-knob" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="inv-switch-check">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          {burst > 0 && (
            <span key={burst} className="inv-sparks">
              {Array.from({ length: SPARKS }, (_, i) => (
                <span key={i} style={{ rotate: `${(360 / SPARKS) * i}deg` }} />
              ))}
            </span>
          )}
        </span>
      </button>

      <div
        id="attend-status"
        aria-live="polite"
        className="mt-2 min-h-11 max-w-xs text-center text-base text-dwor-ink/80"
      >
        {quickError ? (
          <p role="alert" className="py-2 font-medium text-[#8a1c12]">
            {quickError.text}
          </p>
        ) : !open ? (
          <p className="py-2 italic">{pl.rsvp.closed}</p>
        ) : on ? (
          <p className="inv-fade-in">
            {pl.invitation.attendingThanks}{" "}
            <a
              href="#szczegoly"
              className="inline-flex min-h-11 items-center font-medium text-dwor-moss underline decoration-dwor-moss/40 underline-offset-4 hover:decoration-dwor-moss"
            >
              {pl.invitation.detailsLink}
            </a>
          </p>
        ) : declined ? (
          <p className="inv-fade-in py-2 italic">
            {pl.invitation.declinedNote(many)}
          </p>
        ) : (
          <>
            {deadline && <p className="pt-1 italic">{deadline}</p>}
            <button
              type="button"
              disabled={pending}
              onClick={() => set("declined")}
              className="inline-flex min-h-11 items-center text-dwor-ink/70 underline decoration-dwor-ink/25 underline-offset-4 hover:text-dwor-ink hover:decoration-dwor-ink/60"
            >
              {pl.invitation.declineLink(many)}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
