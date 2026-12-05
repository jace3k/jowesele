"use client";

import { useState, useTransition } from "react";
import { saveRsvp } from "@/app/(guest)/actions";
import { pl } from "@/content/pl";
import { formatDateTime } from "@/lib/dates";

type Status = "attending" | "declined";
type Diet = keyof typeof pl.rsvp.diets;
type Transport = keyof typeof pl.rsvp.transports;

export type RsvpFormGuest = {
  id: string;
  name: string;
  isChild: boolean;
  /** eventId → answer (null = not answered yet) */
  answers: Record<string, Status | null>;
  diet: Diet;
  allergies: string;
  needsHighChair: boolean;
};

type Logistics = {
  needsAccommodation: boolean;
  accommodationNights: string;
  transport: Transport | null;
  rideSeatsOffered: number | null;
  notes: string;
};

const card =
  "rounded-3xl border border-dwor-ink/10 bg-white p-5 shadow-sm sm:p-7";
const field =
  "w-full rounded-xl border border-dwor-ink/30 bg-white px-4 text-base text-dwor-ink focus-visible:border-dwor-moss focus-visible:ring-2 focus-visible:ring-dwor-moss/30 focus-visible:outline-none disabled:opacity-70";
const checkbox = "size-5 shrink-0 accent-dwor-ink";

/** Two large radio "buttons" (Będę / Nie będę) for one person and event. */
function AnswerChoice({
  name,
  value,
  onChange,
}: {
  name: string;
  value: Status | null;
  onChange: (v: Status) => void;
}) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-2">
      {(["attending", "declined"] as const).map((s) => (
        <label key={s} className="block">
          <input
            type="radio"
            name={name}
            value={s}
            checked={value === s}
            onChange={() => onChange(s)}
            className="peer sr-only"
          />
          <span className="flex min-h-12 cursor-pointer items-center justify-center rounded-full border border-dwor-ink/30 px-4 text-base font-semibold transition-colors peer-checked:border-dwor-ink peer-checked:bg-dwor-ink peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-dwor-moss/50 peer-focus-visible:ring-offset-2 peer-disabled:cursor-default peer-disabled:opacity-70 hover:border-dwor-ink">
            {s === "attending" ? pl.rsvp.attending : pl.rsvp.declined}
          </span>
        </label>
      ))}
    </div>
  );
}

/**
 * Invitation-page form: an answer per person per invited event, then (for
 * those attending) diet, allergies and a high chair for children, and the
 * household's accommodation and transport. Validated again on the server.
 */
export function RsvpForm({
  open,
  guests: initialGuests,
  events,
  logistics: initialLogistics,
  lastSaved: initialLastSaved,
}: {
  open: boolean;
  guests: RsvpFormGuest[];
  events: { id: string; name: string; when: string }[];
  logistics: Logistics;
  lastSaved: string | null;
}) {
  const [guests, setGuests] = useState(initialGuests);
  const [logistics, setLogistics] = useState(initialLogistics);
  const [lastSaved, setLastSaved] = useState(initialLastSaved);
  const [message, setMessage] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  const updateGuest = (id: string, patch: Partial<RsvpFormGuest>) =>
    setGuests((gs) => gs.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  const updateLogistics = (patch: Partial<Logistics>) =>
    setLogistics((l) => ({ ...l, ...patch }));

  const attends = (g: RsvpFormGuest) =>
    Object.values(g.answers).includes("attending");
  const anyoneAttends = guests.some(attends);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const complete = guests.every((g) =>
      events.every((ev) => g.answers[ev.id] != null),
    );
    if (!complete) {
      setMessage({ kind: "error", text: pl.rsvp.answerAll });
      return;
    }
    const payload = {
      guests: guests.map((g) => ({
        guestId: g.id,
        events: events.map((ev) => ({
          eventId: ev.id,
          status: g.answers[ev.id]!,
        })),
        diet: g.diet,
        allergies: g.allergies,
        needsHighChair: g.isChild && g.needsHighChair,
      })),
      logistics: {
        needsAccommodation: logistics.needsAccommodation,
        accommodationNights: logistics.accommodationNights,
        transport: logistics.transport,
        rideSeatsOffered:
          logistics.transport === "offer_ride"
            ? logistics.rideSeatsOffered
            : null,
        notes: logistics.notes,
      },
    };
    setMessage(null);
    startTransition(async () => {
      const res = await saveRsvp(payload);
      if (res.ok) {
        setLastSaved(formatDateTime(new Date(res.savedAt)));
        setMessage({ kind: "ok", text: pl.rsvp.saved });
        return;
      }
      const text =
        res.error === "session"
          ? pl.rsvp.sessionExpired
          : res.error === "closed"
            ? pl.rsvp.closed
            : res.error === "limited"
              ? pl.invitation.tooManyAttempts
              : pl.common.errorGeneric;
      setMessage({ kind: "error", text });
    });
  }

  return (
    <form onSubmit={submit} className="mt-10" noValidate>
      {!open && (
        <p className="mb-6 rounded-2xl bg-dwor-ink/5 p-4 text-base">
          {pl.rsvp.closed}
        </p>
      )}
      <fieldset disabled={!open || pending} className="space-y-5">
        {guests.map((g) => (
          <section key={g.id} className={card} aria-labelledby={`g-${g.id}`}>
            <h2
              id={`g-${g.id}`}
              className="font-display text-2xl font-semibold sm:text-3xl"
            >
              {g.name}
            </h2>

            <div className="mt-4 space-y-5">
              {events.map((ev) => (
                <fieldset key={ev.id}>
                  <legend className="text-base font-semibold">
                    {ev.name}
                    <span className="block text-sm font-normal text-dwor-ink/75">
                      {ev.when}
                    </span>
                  </legend>
                  <AnswerChoice
                    name={`a-${g.id}-${ev.id}`}
                    value={g.answers[ev.id] ?? null}
                    onChange={(v) =>
                      updateGuest(g.id, {
                        answers: { ...g.answers, [ev.id]: v },
                      })
                    }
                  />
                </fieldset>
              ))}
            </div>

            {attends(g) && (
              <div className="mt-6 space-y-4 border-t border-dwor-ink/10 pt-5">
                <h3 className="text-sm font-semibold tracking-[0.2em] text-dwor-moss uppercase">
                  {pl.rsvp.preferences}
                </h3>
                <div>
                  <label
                    htmlFor={`diet-${g.id}`}
                    className="text-base font-medium"
                  >
                    {pl.rsvp.diet}
                  </label>
                  <select
                    id={`diet-${g.id}`}
                    value={g.diet}
                    onChange={(e) =>
                      updateGuest(g.id, { diet: e.target.value as Diet })
                    }
                    className={`${field} mt-1 h-12`}
                  >
                    {Object.entries(pl.rsvp.diets).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor={`allergies-${g.id}`}
                    className="text-base font-medium"
                  >
                    {pl.rsvp.allergies}
                  </label>
                  <textarea
                    id={`allergies-${g.id}`}
                    value={g.allergies}
                    maxLength={500}
                    rows={2}
                    onChange={(e) =>
                      updateGuest(g.id, { allergies: e.target.value })
                    }
                    className={`${field} mt-1 py-3`}
                  />
                </div>
                {g.isChild && (
                  <label className="flex min-h-11 items-center gap-3 text-base">
                    <input
                      type="checkbox"
                      checked={g.needsHighChair}
                      onChange={(e) =>
                        updateGuest(g.id, { needsHighChair: e.target.checked })
                      }
                      className={checkbox}
                    />
                    {pl.rsvp.highChair}
                  </label>
                )}
              </div>
            )}
          </section>
        ))}

        {anyoneAttends && (
          <section className={card} aria-labelledby="household">
            <h2
              id="household"
              className="font-display text-2xl font-semibold sm:text-3xl"
            >
              {pl.rsvp.household}
            </h2>
            <div className="mt-4 space-y-4">
              <label className="flex min-h-11 items-center gap-3 text-base">
                <input
                  type="checkbox"
                  checked={logistics.needsAccommodation}
                  onChange={(e) =>
                    updateLogistics({ needsAccommodation: e.target.checked })
                  }
                  className={checkbox}
                />
                {pl.rsvp.needsAccommodation}
              </label>
              {logistics.needsAccommodation && (
                <div>
                  <label htmlFor="nights" className="text-base font-medium">
                    {pl.rsvp.accommodationNights}
                  </label>
                  <input
                    id="nights"
                    value={logistics.accommodationNights}
                    maxLength={200}
                    onChange={(e) =>
                      updateLogistics({ accommodationNights: e.target.value })
                    }
                    className={`${field} mt-1 h-12`}
                  />
                </div>
              )}

              <fieldset>
                <legend className="text-base font-medium">
                  {pl.rsvp.transport}
                </legend>
                <div className="mt-1">
                  {Object.entries(pl.rsvp.transports).map(([value, label]) => (
                    <label
                      key={value}
                      className="flex min-h-11 items-center gap-3 text-base"
                    >
                      <input
                        type="radio"
                        name="transport"
                        value={value}
                        checked={logistics.transport === value}
                        onChange={() =>
                          updateLogistics({ transport: value as Transport })
                        }
                        className={checkbox}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              {logistics.transport === "offer_ride" && (
                <div>
                  <label htmlFor="seats" className="text-base font-medium">
                    {pl.rsvp.rideSeats}
                  </label>
                  <select
                    id="seats"
                    value={logistics.rideSeatsOffered ?? ""}
                    onChange={(e) =>
                      updateLogistics({
                        rideSeatsOffered: e.target.value
                          ? Number(e.target.value)
                          : null,
                      })
                    }
                    className={`${field} mt-1 h-12 max-w-40`}
                  >
                    <option value="">–</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="notes" className="text-base font-medium">
                  {pl.rsvp.notes}
                </label>
                <textarea
                  id="notes"
                  value={logistics.notes}
                  maxLength={1000}
                  rows={3}
                  onChange={(e) => updateLogistics({ notes: e.target.value })}
                  className={`${field} mt-1 py-3`}
                />
              </div>
            </div>
          </section>
        )}

        {open && (
          <div className="pt-2 text-center">
            <button
              type="submit"
              className="min-h-12 w-full rounded-full bg-dwor-ink px-8 text-base font-semibold text-white shadow-lg transition-colors hover:bg-dwor-moss focus-visible:ring-2 focus-visible:ring-dwor-moss/50 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-70 sm:w-auto sm:text-lg"
            >
              {pending
                ? pl.rsvp.saving
                : lastSaved
                  ? pl.rsvp.update
                  : pl.rsvp.submit}
            </button>
          </div>
        )}
      </fieldset>

      <div aria-live="polite" className="mt-4 text-center">
        {message && (
          <p
            role={message.kind === "error" ? "alert" : undefined}
            className={
              message.kind === "ok"
                ? "rounded-2xl bg-[#e3f1e6] p-4 text-base font-medium text-dwor-ink"
                : "rounded-2xl bg-[#fdecea] p-4 text-base font-medium text-[#8a1c12]"
            }
          >
            {message.text}
          </p>
        )}
        {lastSaved && (
          <p className="mt-3 text-sm text-dwor-ink/75">
            {pl.rsvp.lastSaved(lastSaved)}
          </p>
        )}
      </div>
    </form>
  );
}
