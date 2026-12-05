import type { CSSProperties } from "react";
import { redirect } from "next/navigation";
import { AttendanceSwitch } from "@/components/invitation/attendance-switch";
import {
  invitationScript,
  invitationSerif,
} from "@/components/invitation/fonts";
import {
  RsvpProvider,
  type RsvpFormGuest,
} from "@/components/invitation/rsvp-context";
import { RsvpDetails } from "@/components/invitation/rsvp-form";
import "@/components/invitation/invitation.css";
import { pl } from "@/content/pl";
import { db } from "@/db";
import {
  formatDate,
  formatDateTime,
  formatDayMonth,
  formatTime,
  formatWeekday,
  warsawIsoDay,
} from "@/lib/dates";
import { getCurrentInvitation } from "@/lib/invitation-access";
import { isRsvpOpen } from "@/lib/rsvp-deadline";

export const metadata = { title: pl.invitation.pageTitle };

/** Every page renders per request (root layout), so this is the request time. */
const requestTime = () => new Date();

/** Inline entrance delay (seconds) consumed by invitation.css. */
const delay = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

/** "Ola i Jacek" → "O & J" for the wax seal. */
const monogram = (names: string) =>
  names
    .split(/\s+i\s+|\s*&\s*/)
    .map((n) => n.trim()[0])
    .filter(Boolean)
    .join(" & ");

/**
 * The household's invitation: a card slid out of its envelope with the date,
 * times and places and a one-tap answer; the guests' names are written on
 * the envelope; detailed answers (per person, diet, lodging, transport)
 * follow below.
 */
export default async function Page() {
  const [invitation, settings] = await Promise.all([
    getCurrentInvitation(),
    db.query.settings.findFirst({
      columns: { rsvpDeadline: true, coupleNames: true },
    }),
  ]);
  if (!invitation) redirect("/");

  const deadline = settings?.rsvpDeadline ?? null;
  const open = isRsvpOpen(deadline, requestTime());
  const coupleNames = settings?.coupleNames ?? pl.home.coupleFallback;
  const names = invitation.guests.map((g) =>
    [g.firstName, g.lastName].filter(Boolean).join(" "),
  );

  const guests: RsvpFormGuest[] = invitation.guests.map((g, i) => ({
    id: g.id,
    name: names[i]!,
    isChild: g.isChild,
    answers: Object.fromEntries(
      invitation.events.map((e) => {
        const status = g.rsvps.find((r) => r.eventId === e.id)?.status;
        return [e.id, status === "pending" ? null : (status ?? null)];
      }),
    ),
    diet: g.preferences?.diet ?? "standard",
    allergies: g.preferences?.allergies ?? "",
    needsHighChair: g.preferences?.needsHighChair ?? false,
  }));

  const l = invitation.logistics;
  const first = invitation.events[0];
  const mainDay = first ? warsawIsoDay(first.startsAt) : null;

  return (
    <div
      className={`${invitationSerif.variable} ${invitationScript.variable} inv-root text-dwor-ink`}
    >
      <RsvpProvider
        open={open}
        events={invitation.events.map((e) => ({
          id: e.id,
          name: e.name,
          when: formatDateTime(e.startsAt),
        }))}
        guests={guests}
        logistics={{
          needsAccommodation: l?.needsAccommodation ?? false,
          accommodationNights: l?.accommodationNights ?? "",
          transport: l?.transport ?? null,
          rideSeatsOffered: l?.rideSeatsOffered ?? null,
          notes: l?.notes ?? "",
        }}
        lastSaved={
          invitation.rsvpSubmittedAt
            ? formatDateTime(invitation.rsvpSubmittedAt)
            : null
        }
      >
        <div className="mx-auto w-full max-w-lg px-3 pt-5 pb-14 sm:px-5 sm:pt-12">
          <div className="inv-envelope">
            <div className="inv-env-back" aria-hidden="true" />
            <div className="inv-env-flap" aria-hidden="true" />

            <article
              className="inv-paper inv-sheet"
              aria-labelledby="inv-couple"
            >
              <div className="inv-paper-in" style={delay(0.55)}>
                <p className="text-lg text-balance italic sm:text-xl">
                  {invitation.salutation}
                </p>
                <p className="mt-1 text-[0.8rem] font-medium tracking-[0.22em] text-dwor-moss uppercase sm:text-sm">
                  {pl.invitation.invitedBody}
                </p>

                <h1
                  id="inv-couple"
                  className="inv-script mt-3 text-[clamp(2.9rem,13vw,4.25rem)] leading-[1.05]"
                >
                  {coupleNames}
                </h1>

                <div className="inv-rule mx-auto my-3.5" aria-hidden="true">
                  <span />
                </div>

                {first && (
                  <p className="leading-tight">
                    <span className="block text-[0.8rem] font-medium tracking-[0.22em] text-dwor-moss uppercase sm:text-sm">
                      {formatWeekday(first.startsAt)}
                    </span>
                    <span className="mt-1 block text-[1.85rem] font-medium sm:text-4xl">
                      {formatDate(first.startsAt)}
                    </span>
                  </p>
                )}

                <ul className="mt-4 space-y-3">
                  {invitation.events.map((e) => (
                    <li key={e.id} className="leading-snug">
                      <p className="text-lg sm:text-xl">
                        <span className="font-semibold tabular-nums">
                          {warsawIsoDay(e.startsAt) === mainDay
                            ? formatTime(e.startsAt)
                            : `${formatDayMonth(e.startsAt)}, ${formatTime(e.startsAt)}`}
                        </span>
                        <span className="text-dwor-ink/45"> · </span>
                        <span className="italic">{e.name}</span>
                      </p>
                      <p className="text-base text-dwor-ink/80">
                        {e.venueName}, {e.address}
                      </p>
                    </li>
                  ))}
                </ul>

                <AttendanceSwitch
                  deadline={
                    deadline ? pl.rsvp.deadline(formatDate(deadline)) : null
                  }
                />
              </div>
            </article>

            <div className="inv-env-front">
              <div className="inv-env-pocket" aria-hidden="true" />
              <div className="inv-seal" aria-hidden="true">
                <span>{monogram(coupleNames)}</span>
              </div>
              <div className="relative px-6 pt-[4.6rem] pb-6 text-center">
                <p className="text-[0.75rem] font-medium tracking-[0.22em] text-dwor-ink/70 uppercase">
                  {pl.invitation.invitedLead}
                </p>
                <p className="mt-1 text-lg leading-snug text-balance italic">
                  {names.join(", ")}
                </p>
              </div>
            </div>
          </div>

          <section
            id="szczegoly"
            aria-labelledby="details-title"
            className="mt-14 scroll-mt-6"
          >
            <header className="mb-6 text-center">
              <h2
                id="details-title"
                className="inv-script text-[2.6rem] leading-tight"
              >
                {pl.invitation.detailsTitle}
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-base text-pretty text-dwor-ink/80">
                {pl.invitation.detailsLead}
              </p>
            </header>
            <RsvpDetails />
          </section>
        </div>
      </RsvpProvider>
    </div>
  );
}
