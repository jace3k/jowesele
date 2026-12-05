import { redirect } from "next/navigation";
import {
  RsvpForm,
  type RsvpFormGuest,
} from "@/components/invitation/rsvp-form";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { formatDate, formatDateTime } from "@/lib/dates";
import { getCurrentInvitation } from "@/lib/invitation-access";
import { isRsvpOpen } from "@/lib/rsvp-deadline";

export const metadata = { title: pl.invitation.pageTitle };

/** Every page renders per request (root layout), so this is the request time. */
const requestTime = () => new Date();

/**
 * The household's invitation: who is invited (as the couple entered them),
 * an answer per person and event, preferences and logistics.
 */
export default async function Page() {
  const [invitation, settings] = await Promise.all([
    getCurrentInvitation(),
    db.query.settings.findFirst({ columns: { rsvpDeadline: true } }),
  ]);
  if (!invitation) redirect("/");

  const deadline = settings?.rsvpDeadline ?? null;
  const open = isRsvpOpen(deadline, requestTime());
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

  return (
    <div className="bg-linear-to-b from-[#dcebf1] via-background to-background text-dwor-ink">
      <div className="mx-auto w-full max-w-2xl px-5 pt-24 pb-16 sm:pt-28">
        <header className="text-center">
          <p className="text-sm font-semibold tracking-[0.3em] text-dwor-moss uppercase">
            {pl.invitation.pageTitle}
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold text-balance italic sm:text-5xl">
            {invitation.salutation}
          </h1>
          <p className="mt-6 text-base text-dwor-ink/80">
            {pl.invitation.invitedLead}
          </p>
          <ul className="mt-2 space-y-1 font-display text-2xl font-semibold sm:text-3xl">
            {names.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <p className="mx-auto mt-6 max-w-md text-base text-pretty text-dwor-ink/85 sm:text-lg">
            {pl.invitation.invitedBody}
          </p>
          {deadline && open && (
            <p className="mt-3 text-base font-medium">
              {pl.rsvp.deadline(formatDate(deadline))}
            </p>
          )}
        </header>

        <RsvpForm
          open={open}
          guests={guests}
          events={invitation.events.map((e) => ({
            id: e.id,
            name: e.name,
            when: formatDateTime(e.startsAt),
          }))}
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
        />
      </div>
    </div>
  );
}
