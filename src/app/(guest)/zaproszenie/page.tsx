import type { CSSProperties } from "react";
import { LogOut } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { leaveInvitation } from "@/app/(guest)/actions";
import flowersEnd from "@/assets/flowers-end.webp";
import flowersStart from "@/assets/flowers-start.webp";
import {
  invitationSerif,
  invitationWestern,
} from "@/components/invitation/fonts";
import {
  RsvpProvider,
  type RsvpFormGuest,
} from "@/components/invitation/rsvp-context";
import { ContactPreferences } from "@/components/invitation/contact-preferences";
import { RsvpAnswer } from "@/components/invitation/rsvp-answer";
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
import { formatPhone } from "@/lib/phone";
import { isRsvpOpen } from "@/lib/rsvp-deadline";

export const metadata = { title: pl.invitation.pageTitle };

/** Every page renders per request (root layout), so this is the request time. */
const requestTime = () => new Date();

/** Inline entrance delay (seconds) consumed by invitation.css. */
const delay = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

/** Splits "Ola i Jacek" into both names; null if the format differs. */
function splitNames(names: string): [string, string] | null {
  const parts = names.trim().split(/\s+i\s+/);
  return parts.length === 2 && parts[0] && parts[1]
    ? [parts[0], parts[1]]
    : null;
}

/**
 * The household's invitation: a white card with flowers in two corners. The
 * couple's names, then date, times and places, then a yes/no answer; after "yes" the guests' diets and a household note unfold
 * under it.
 */
export default async function Page() {
  const [invitation, settings] = await Promise.all([
    getCurrentInvitation(),
    db.query.settings.findFirst({
      columns: {
        rsvpDeadline: true,
        coupleNames: true,
        notificationsEnabled: true,
      },
    }),
  ]);
  if (!invitation) redirect("/");

  const deadline = settings?.rsvpDeadline ?? null;
  const open = isRsvpOpen(deadline, requestTime());
  const coupleNames = settings?.coupleNames ?? pl.home.coupleFallback;
  const couple = splitNames(coupleNames);
  // The companion (created by the guest) is edited separately.
  const household = invitation.guests.filter((g) => !g.isPlusOne);
  const companion = invitation.guests.find((g) => g.isPlusOne);
  const names = household.map((g) =>
    [g.firstName, g.lastName].filter(Boolean).join(" "),
  );

  const guests: RsvpFormGuest[] = household.map((g, i) => ({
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
      className={`${invitationSerif.variable} ${invitationWestern.variable} inv-root text-dwor-ink`}
    >
      <RsvpProvider
        prefs={{
          diet: invitation.showDiet,
          accommodation: invitation.showAccommodation,
          notes: invitation.showNotes,
        }}
        open={open}
        allowPlusOne={invitation.allowPlusOne}
        plusOne={
          companion
            ? {
                firstName: companion.firstName,
                lastName: companion.lastName,
                diet: companion.preferences?.diet ?? "standard",
                answers: Object.fromEntries(
                  invitation.events.map((e) => {
                    const status = companion.rsvps.find(
                      (r) => r.eventId === e.id,
                    )?.status;
                    return [
                      e.id,
                      status === "pending" ? null : (status ?? null),
                    ];
                  }),
                ),
              }
            : null
        }
        events={invitation.events.map((e) => ({
          id: e.id,
          name: e.name,
          when: formatDateTime(e.startsAt),
          day: warsawIsoDay(e.startsAt),
        }))}
        guests={guests}
        logistics={{
          // Until the household saves its own answer, the couple's preset.
          needsAccommodation: l
            ? l.needsAccommodation
            : invitation.defaultNeedsAccommodation,
          accommodationNights:
            (l
              ? l.accommodationNights
              : invitation.defaultAccommodationNights) ?? "",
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
        <div className="mx-auto w-full max-w-lg px-4 pt-[4.5rem] pb-16 sm:px-5 sm:pt-16">
          <div className="inv-stack">
            <article
              className="inv-card inv-sheet"
              aria-labelledby="inv-couple"
            >
              <Image
                src={flowersStart}
                alt=""
                loading="eager"
                unoptimized
                className="inv-flowers inv-flowers-start"
              />
              <Image
                src={flowersEnd}
                alt=""
                unoptimized
                className="inv-flowers inv-flowers-end"
              />
              <div className="inv-card-in" style={delay(0.35)}>
                <h1
                  id="inv-couple"
                  className="inv-title text-[clamp(1.75rem,8.5vw,3.1rem)] leading-[1.05] text-balance uppercase"
                >
                  <Link
                    href="/"
                    className="rounded-lg transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:ring-offset-2 focus-visible:outline-none"
                  >
                    {couple ? (
                      <>
                        {couple[0]}
                        <span className="mx-[0.25em] text-[0.6em]">i</span>
                        {couple[1]}
                      </>
                    ) : (
                      coupleNames
                    )}
                  </Link>
                </h1>
                <div className="inv-rule mx-auto my-4" aria-hidden="true">
                  <span />
                </div>

                <p className="text-lg text-balance italic sm:text-xl">
                  {invitation.salutation}
                </p>
                <p className="mt-1 text-base text-balance text-dwor-moss italic sm:text-lg">
                  {pl.invitation.invitedBody}
                </p>

                {first && (
                  <p className="mt-6 leading-tight">
                    <span className="block text-[0.8rem] font-medium tracking-[0.22em] text-dwor-moss uppercase sm:text-sm">
                      {formatWeekday(first.startsAt)}
                    </span>
                    <span className="inv-western mt-1.5 block text-[1.6rem] sm:text-3xl">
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
                  {invitation.accommodation && (
                    <li className="leading-snug">
                      <p className="text-lg sm:text-xl">
                        <span className="font-semibold">
                          {pl.invitation.hotelLabel}
                        </span>
                        <span className="text-dwor-ink/45"> · </span>
                        <span className="italic">
                          {invitation.accommodation.name}
                        </span>
                      </p>
                      {invitation.accommodation.address && (
                        <p className="text-base text-dwor-ink/80">
                          {invitation.accommodation.address}
                        </p>
                      )}
                    </li>
                  )}
                </ul>

                <RsvpAnswer
                  deadline={
                    deadline ? pl.rsvp.deadline(formatDate(deadline)) : null
                  }
                />

                {settings?.notificationsEnabled && (
                  <ContactPreferences
                    guests={invitation.guests
                      .filter((g) => !g.isChild)
                      .map((g) => ({
                        id: g.id,
                        name: [g.firstName, g.lastName]
                          .filter(Boolean)
                          .join(" "),
                        email: g.email ?? "",
                        phone: g.phoneE164 ? formatPhone(g.phoneE164) : "",
                        emailOptIn: g.emailOptIn,
                        smsOptIn: g.smsOptIn,
                      }))}
                  />
                )}

                <footer className="mt-6 border-t border-dwor-gold/40 pt-4">
                  <p className="text-[0.75rem] font-medium tracking-[0.22em] text-dwor-ink/70 uppercase">
                    {pl.invitation.invitedLead}
                  </p>
                  <p className="mt-0.5 text-base text-balance italic">
                    {names.join(", ")}
                  </p>
                  {/* Shared phones: forget this invitation to open another. */}
                  <form action={leaveInvitation} className="mt-2">
                    <button
                      type="submit"
                      className="-mx-3 inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-[0.95rem] text-dwor-ink/70 underline decoration-dwor-gold/60 underline-offset-4 transition-colors hover:text-dwor-ink hover:decoration-dwor-ink/60 focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none"
                    >
                      <LogOut aria-hidden className="size-4 shrink-0" />
                      {pl.invitation.openAnother}
                    </button>
                  </form>
                </footer>
              </div>
            </article>
          </div>
        </div>
      </RsvpProvider>
    </div>
  );
}
