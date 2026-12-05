"use client";

import { pl } from "@/content/pl";
import { Reveal } from "./reveal";
import {
  useRsvp,
  type Diet,
  type RsvpFormGuest,
  type Transport,
} from "./rsvp-context";

const field =
  "w-full rounded-lg border border-dwor-ink/25 bg-white/80 px-3.5 text-base text-dwor-ink focus-visible:border-dwor-moss focus-visible:ring-2 focus-visible:ring-dwor-moss/30 focus-visible:outline-none disabled:opacity-70";
const label = "text-base font-medium";
const checkbox = "size-5 shrink-0 accent-dwor-forest";

const attends = (g: RsvpFormGuest) =>
  Object.values(g.answers).includes("attending");

/**
 * Optional details behind the button on the card: who comes to which event
 * (only when there is more than one), diet and allergies per attending
 * person, the household's lodging and transport. Saved with its own button.
 */
export function PreferencesPanel() {
  const {
    events,
    guests,
    logistics,
    lastSaved,
    pending,
    message: anyMessage,
    updateGuest,
    updateLogistics,
    save,
  } = useRsvp();
  const message = anyMessage?.source === "details" ? anyMessage : null;
  const many = guests.length > 1;
  const anyoneAttends = guests.some(attends);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    // Unticked (or never answered) events count as "not coming".
    save(
      "details",
      guests.map((g) => ({
        ...g,
        answers: Object.fromEntries(
          events.map((ev) => [ev.id, g.answers[ev.id] ?? "declined"]),
        ),
      })),
    );
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="mt-5 border-t border-dwor-ink/10 pt-5 text-left"
    >
      <fieldset disabled={pending} className="space-y-6">
        {guests.map((g) => (
          <fieldset key={g.id} className="space-y-4">
            {many && (
              <legend className="mb-3 text-xl font-medium italic">
                {g.name}
              </legend>
            )}

            {events.length > 1 && (
              <div>
                <p className={label}>{pl.invitation.attendsEvents}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {events.map((ev) => (
                    <label key={ev.id}>
                      <input
                        type="checkbox"
                        checked={g.answers[ev.id] === "attending"}
                        onChange={(e) =>
                          updateGuest(g.id, {
                            answers: {
                              ...g.answers,
                              [ev.id]: e.target.checked
                                ? "attending"
                                : "declined",
                            },
                          })
                        }
                        className="peer sr-only"
                      />
                      <span className="inv-chip">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M5 12.5l4.5 4.5L19 7.5" />
                        </svg>
                        {ev.name}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <Reveal show={attends(g)}>
              <div className="space-y-4">
                <div>
                  <label htmlFor={`diet-${g.id}`} className={label}>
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
                    {Object.entries(pl.rsvp.diets).map(([value, text]) => (
                      <option key={value} value={value}>
                        {text}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`allergies-${g.id}`} className={label}>
                    {pl.rsvp.allergies}
                  </label>
                  <input
                    id={`allergies-${g.id}`}
                    value={g.allergies}
                    maxLength={500}
                    onChange={(e) =>
                      updateGuest(g.id, { allergies: e.target.value })
                    }
                    className={`${field} mt-1 h-12`}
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
            </Reveal>
          </fieldset>
        ))}

        <Reveal show={anyoneAttends}>
          <div className="space-y-4 border-t border-dwor-ink/10 pt-5">
            <label className="flex min-h-11 items-center gap-3 text-base font-medium">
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
            <Reveal show={logistics.needsAccommodation}>
              <label htmlFor="nights" className={label}>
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
            </Reveal>

            <div>
              <label htmlFor="transport" className={label}>
                {pl.rsvp.transport}
              </label>
              <select
                id="transport"
                value={logistics.transport ?? ""}
                onChange={(e) =>
                  updateLogistics({
                    transport: (e.target.value || null) as Transport | null,
                  })
                }
                className={`${field} mt-1 h-12`}
              >
                <option value="">–</option>
                {Object.entries(pl.rsvp.transports).map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            </div>
            <Reveal show={logistics.transport === "offer_ride"}>
              <label htmlFor="seats" className={label}>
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
                className={`${field} mt-1 h-12 max-w-32`}
              >
                <option value="">–</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </Reveal>

            <div>
              <label htmlFor="notes" className={label}>
                {pl.rsvp.notes}
              </label>
              <textarea
                id="notes"
                value={logistics.notes}
                maxLength={1000}
                rows={2}
                onChange={(e) => updateLogistics({ notes: e.target.value })}
                className={`${field} mt-1 py-3`}
              />
            </div>
          </div>
        </Reveal>

        <div className="text-center">
          <button type="submit" className="inv-save">
            {pending ? pl.rsvp.saving : pl.invitation.savePreferences}
          </button>
        </div>
      </fieldset>

      <div aria-live="polite" className="mt-3 text-center text-base">
        {message && (
          <p
            role={message.kind === "error" ? "alert" : undefined}
            className={
              message.kind === "ok"
                ? "font-medium text-dwor-moss"
                : "font-medium text-[#8a1c12]"
            }
          >
            {message.kind === "ok"
              ? pl.invitation.preferencesSaved
              : message.text}
          </p>
        )}
        {lastSaved && (
          <p className="mt-1 text-sm text-dwor-ink/70">
            {pl.rsvp.lastSaved(lastSaved)}
          </p>
        )}
      </div>
    </form>
  );
}
