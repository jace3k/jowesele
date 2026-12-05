"use client";

import {
  BedDouble,
  CalendarCheck,
  Carrot,
  Church,
  PartyPopper,
  Check,
  ChevronLeft,
  ChevronRight,
  Drumstick,
  House,
  Hotel,
  Pencil,
  Sprout,
  UserPlus,
  Utensils,
  WheatOff,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { pl } from "@/content/pl";
import { invitationSerif, invitationWestern } from "./fonts";
import { Reveal } from "./reveal";
import { useRsvp, type Diet, type RsvpFormGuest } from "./rsvp-context";

const DIET_ICONS: Record<Diet, LucideIcon> = {
  standard: Drumstick,
  vegetarian: Carrot,
  vegan: Sprout,
  gluten_free: WheatOff,
  other: Utensils,
};
const DIETS = Object.keys(DIET_ICONS) as Diet[];

const dialogClass = `${invitationSerif.variable} ${invitationWestern.variable} inv-dialog inv-sheet`;
const closeLink =
  "mx-auto inline-flex min-h-11 items-center px-4 text-base text-dwor-ink/70 underline decoration-dwor-ink/25 underline-offset-4 hover:text-dwor-ink";
const field =
  "mt-1 h-12 w-full rounded-lg border border-dwor-ink/25 bg-white/80 px-3.5 text-base text-dwor-ink focus-visible:border-dwor-moss focus-visible:ring-2 focus-visible:ring-dwor-moss/30 focus-visible:outline-none";

/** The diet choices with icons; `compact` lays them out two per row. */
function DietOptions({
  value,
  onSelect,
  compact = false,
}: {
  value: Diet;
  onSelect: (d: Diet) => void;
  compact?: boolean;
}) {
  return (
    <div className={`grid gap-2 ${compact ? "grid-cols-2" : ""}`}>
      {DIETS.map((d) => {
        const Icon = DIET_ICONS[d];
        const selected = value === d;
        return (
          <button
            key={d}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(d)}
            className="inv-diet-option"
            data-compact={compact || undefined}
          >
            <span className="inv-tile-icon" aria-hidden="true">
              <Icon />
            </span>
            <span className="flex-1 text-left">
              <span
                className={`block font-medium ${compact ? "text-base leading-tight" : "text-lg"}`}
              >
                {pl.invitation.diets[d]}
              </span>
              {d === "other" && !compact && (
                <span className="block text-sm text-dwor-ink/70">
                  {pl.invitation.dietOtherHint}
                </span>
              )}
            </span>
            {selected && !compact && (
              <Check className="size-5 shrink-0" aria-hidden="true" />
            )}
          </button>
        );
      })}
    </div>
  );
}

type Step = "diet" | "events" | "hotel";
const STEPS: { id: Step; Icon: LucideIcon }[] = [
  { id: "diet", Icon: Utensils },
  { id: "events", Icon: CalendarCheck },
  { id: "hotel", Icon: BedDouble },
];

/** One icon per event, in order (the couple configures two). */
const EVENT_ICONS: LucideIcon[] = [Church, PartyPopper, CalendarCheck];

/** A tile icon that is struck through (and dimmed) when its option is off. */
function StatusIcon({
  Icon,
  off,
  label,
}: {
  Icon: LucideIcon;
  off?: boolean;
  label: string;
}) {
  return (
    <span className="inv-status-icon" data-off={off || undefined}>
      <Icon aria-hidden="true" />
      {off && (
        <svg
          viewBox="0 0 24 24"
          className="inv-status-slash"
          aria-hidden="true"
        >
          <path d="M4 4L20 20" />
        </svg>
      )}
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** A big yes/no style option used by the events and hotel steps. */
function ChoiceRow({
  selected,
  Icon,
  label,
  sub,
  onClick,
}: {
  selected: boolean;
  Icon: LucideIcon;
  label: string;
  sub?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className="inv-diet-option"
    >
      <span className="inv-tile-icon" aria-hidden="true">
        <Icon />
      </span>
      <span className="flex-1 text-left">
        <span className="block text-lg font-medium">{label}</span>
        {sub && <span className="block text-sm text-dwor-ink/70">{sub}</span>}
      </span>
      {selected && <Check className="size-5 shrink-0" aria-hidden="true" />}
    </button>
  );
}

/**
 * One guest's settings as a three-step wizard (diet, events, hotel). The
 * steps are tabs, so the guest can jump between them freely; every choice is
 * saved right away.
 */
function GuestWizard({
  guestId,
  onClose,
}: {
  guestId: string;
  onClose: () => void;
}) {
  const { events, guests, logistics, message, save } = useRsvp();
  const [step, setStep] = useState<Step>("diet");
  const [lastHint, setLastHint] = useState(false);
  const guest = guests.find((g) => g.id === guestId);
  if (!guest) return null;
  const index = STEPS.findIndex((s) => s.id === step);
  const t = pl.invitation.wizard;

  function patchGuest(patch: Partial<RsvpFormGuest>) {
    save("guest", {
      guests: guests.map((g) => (g.id === guestId ? { ...g, ...patch } : g)),
    });
  }

  const attending = events.filter((e) => guest.answers[e.id] === "attending");
  // The last attended event can't be switched off here: that is "no".
  const othersAttend = guests.some(
    (g) =>
      g.id !== guestId && events.some((e) => g.answers[e.id] === "attending"),
  );

  function toggleEvent(eventId: string) {
    const on = guest!.answers[eventId] === "attending";
    if (on && attending.length === 1 && !othersAttend) {
      setLastHint(true);
      return;
    }
    setLastHint(false);
    patchGuest({
      answers: { ...guest!.answers, [eventId]: on ? "declined" : "attending" },
    });
  }

  const error = message?.source === "guest" && message.kind === "error";

  return (
    <>
      <DialogTitle className="inv-western text-center text-[1.6rem] leading-tight font-normal">
        {guest.name}
      </DialogTitle>
      <DialogDescription className="sr-only">
        {pl.invitation.tilesHint}
      </DialogDescription>

      <div
        role="tablist"
        aria-label={t.stepsLabel}
        className="grid grid-cols-3 gap-1.5"
      >
        {STEPS.map(({ id, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`wiz-tab-${id}`}
            aria-selected={step === id}
            aria-controls="wiz-panel"
            onClick={() => setStep(id)}
            className="inv-wiz-tab"
          >
            <Icon aria-hidden="true" />
            <span>{t.steps[id]}</span>
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id="wiz-panel"
        aria-labelledby={`wiz-tab-${step}`}
        className="grid min-h-[17rem] content-start gap-2"
      >
        {step === "diet" && (
          <DietOptions
            value={guest.diet}
            onSelect={(diet) => diet !== guest.diet && patchGuest({ diet })}
            compact
          />
        )}

        {step === "events" && (
          <>
            <p className="text-center text-base text-dwor-ink/75 italic">
              {t.eventsLead(guest.name)}
            </p>
            {events.map((e) => (
              <ChoiceRow
                key={e.id}
                selected={guest.answers[e.id] === "attending"}
                Icon={CalendarCheck}
                label={e.name}
                sub={e.when}
                onClick={() => toggleEvent(e.id)}
              />
            ))}
            {lastHint && (
              <p role="status" className="text-sm text-dwor-ink/75 italic">
                {t.eventsKeepOne}
              </p>
            )}
          </>
        )}

        {step === "hotel" && (
          <>
            <p className="text-center text-base text-dwor-ink/75 italic">
              {t.hotelLead}
              {guests.length > 1 && (
                <>
                  <br />
                  {t.hotelShared}
                </>
              )}
            </p>
            <ChoiceRow
              selected={logistics.needsAccommodation}
              Icon={Hotel}
              label={t.hotelYes}
              onClick={() =>
                !logistics.needsAccommodation &&
                save("guest", {
                  logistics: { ...logistics, needsAccommodation: true },
                })
              }
            />
            <ChoiceRow
              selected={!logistics.needsAccommodation}
              Icon={House}
              label={t.hotelNo}
              onClick={() =>
                logistics.needsAccommodation &&
                save("guest", {
                  logistics: { ...logistics, needsAccommodation: false },
                })
              }
            />
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="text-base font-medium text-[#8a1c12]">
          {message.text}
        </p>
      )}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setStep(STEPS[index - 1]!.id)}
          className={`inv-wiz-nav ${index === 0 ? "invisible" : ""}`}
          disabled={index === 0}
        >
          <ChevronLeft aria-hidden="true" />
          {t.back}
        </button>
        {index < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => setStep(STEPS[index + 1]!.id)}
            className="inv-wiz-nav"
          >
            {t.next}
            <ChevronRight aria-hidden="true" />
          </button>
        ) : (
          <button type="button" onClick={onClose} className="inv-save">
            {t.done}
          </button>
        )}
      </div>
    </>
  );
}

/**
 * After "yes": one tile per guest summarising diet, events and hotel;
 * tapping a tile opens the wizard to change any of them. When the invitation
 * allows a companion, one more tile adds (or edits) them.
 */
export function GuestDietTiles() {
  const { events, guests, logistics, plusOne, allowPlusOne, message } =
    useRsvp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [plusOneOpen, setPlusOneOpen] = useState(false);
  const tiles = guests.length + (allowPlusOne ? 1 : 0);
  const t = pl.invitation.wizard;

  const error =
    message && message.source === "plusOne" && message.kind === "error"
      ? message
      : null;
  const plusOneName = plusOne
    ? [plusOne.firstName, plusOne.lastName].filter(Boolean).join(" ")
    : "";
  const PlusOneIcon = plusOne ? DIET_ICONS[plusOne.diet] : UserPlus;

  return (
    <div className="mt-5">
      <p className="text-sm text-dwor-ink/70 italic">
        {pl.invitation.tilesHint}
      </p>
      <ul
        className={`mt-2.5 grid gap-2.5 ${tiles > 1 ? "grid-cols-2" : "mx-auto max-w-[16rem] grid-cols-1"}`}
      >
        {guests.map((g) => {
          const DietIcon = DIET_ICONS[g.diet];
          return (
            <li key={g.id}>
              <button
                type="button"
                onClick={() => setEditingId(g.id)}
                aria-label={pl.invitation.changeGuest(g.name)}
                className="inv-tile"
              >
                <Pencil className="inv-tile-edit" aria-hidden="true" />
                <span className="text-lg leading-tight font-medium text-balance">
                  {g.name}
                </span>
                <span className="inv-tile-icons">
                  <StatusIcon
                    key={g.diet}
                    Icon={DietIcon}
                    label={pl.invitation.diets[g.diet]}
                  />
                  {events.map((e, i) => (
                    <StatusIcon
                      key={e.id}
                      Icon={EVENT_ICONS[i] ?? CalendarCheck}
                      off={g.answers[e.id] !== "attending"}
                      label={`${e.name}: ${g.answers[e.id] === "attending" ? t.yes : t.no}`}
                    />
                  ))}
                  <StatusIcon
                    Icon={BedDouble}
                    off={!logistics.needsAccommodation}
                    label={
                      logistics.needsAccommodation
                        ? t.hotelTileYes
                        : t.hotelTileNo
                    }
                  />
                </span>
              </button>
            </li>
          );
        })}
        {allowPlusOne && (
          <li>
            <button
              type="button"
              onClick={() => setPlusOneOpen(true)}
              className="inv-tile"
              data-add={plusOne ? undefined : true}
            >
              {plusOne && (
                <Pencil className="inv-tile-edit" aria-hidden="true" />
              )}
              <span className="inv-tile-icon" aria-hidden="true">
                <PlusOneIcon key={plusOne?.diet ?? "add"} />
              </span>
              {plusOne ? (
                <>
                  <span className="text-lg leading-tight font-medium text-balance">
                    {plusOneName}
                  </span>
                  <span className="text-sm text-dwor-ink/70">
                    {pl.invitation.diets[plusOne.diet]}
                  </span>
                  <span className="text-xs tracking-[0.15em] text-dwor-moss uppercase">
                    {pl.invitation.plusOne.badge}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-lg leading-tight font-medium text-balance">
                    {pl.invitation.plusOne.title}
                  </span>
                  <span className="text-sm text-balance text-dwor-ink/70">
                    {pl.invitation.plusOne.addHint}
                  </span>
                </>
              )}
            </button>
          </li>
        )}
      </ul>
      {error && (
        <p role="alert" className="mt-2 text-base font-medium text-[#8a1c12]">
          {error.text}
        </p>
      )}

      <Dialog
        open={editingId !== null}
        onOpenChange={(o) => !o && setEditingId(null)}
      >
        <DialogContent showCloseButton={false} className={dialogClass}>
          {editingId && (
            <GuestWizard
              key={editingId}
              guestId={editingId}
              onClose={() => setEditingId(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {allowPlusOne && (
        <Dialog open={plusOneOpen} onOpenChange={setPlusOneOpen}>
          <DialogContent showCloseButton={false} className={dialogClass}>
            {plusOneOpen && (
              <PlusOneForm
                many={guests.length > 1}
                onDone={() => setPlusOneOpen(false)}
              />
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

/**
 * The companion's name and diet. Saving creates or updates them; the
 * second button removes them ("coming without a companion").
 */
function PlusOneForm({ many, onDone }: { many: boolean; onDone: () => void }) {
  const { plusOne, save } = useRsvp();
  const [firstName, setFirstName] = useState(plusOne?.firstName ?? "");
  const [lastName, setLastName] = useState(plusOne?.lastName ?? "");
  const [diet, setDiet] = useState<Diet>(plusOne?.diet ?? "standard");
  const [error, setError] = useState(false);
  const t = pl.invitation.plusOne;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!firstName.trim()) {
          setError(true);
          return;
        }
        save("plusOne", {
          plusOne: {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            diet,
          },
        });
        onDone();
      }}
      className="grid gap-4"
    >
      <DialogTitle className="inv-western text-center text-[1.6rem] leading-tight font-normal">
        {t.title}
      </DialogTitle>
      <DialogDescription className="-mt-2 text-center text-base text-dwor-ink/75 italic">
        {t.lead(many)}
      </DialogDescription>
      <div>
        <label htmlFor="p1-first" className="text-base font-medium">
          {t.firstName}
        </label>
        <input
          id="p1-first"
          value={firstName}
          maxLength={80}
          autoComplete="off"
          aria-invalid={error || undefined}
          aria-describedby={error ? "p1-error" : undefined}
          onChange={(e) => {
            setFirstName(e.target.value);
            setError(false);
          }}
          className={field}
        />
        {error && (
          <p
            id="p1-error"
            role="alert"
            className="mt-1 text-base font-medium text-[#8a1c12]"
          >
            {t.nameRequired}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="p1-last" className="text-base font-medium">
          {t.lastName}
        </label>
        <input
          id="p1-last"
          value={lastName}
          maxLength={80}
          autoComplete="off"
          onChange={(e) => setLastName(e.target.value)}
          className={field}
        />
      </div>
      <div>
        <p className="mb-1.5 text-base font-medium">{pl.rsvp.diet}</p>
        <DietOptions value={diet} onSelect={setDiet} compact />
      </div>
      <div className="grid gap-1 text-center">
        <button type="submit" className="inv-save">
          {t.save}
        </button>
        {plusOne ? (
          <button
            type="button"
            onClick={() => {
              save("plusOne", { plusOne: null });
              onDone();
            }}
            className={closeLink}
          >
            {t.remove(many)}
          </button>
        ) : (
          <button type="button" onClick={onDone} className={closeLink}>
            {pl.common.close}
          </button>
        )}
      </div>
    </form>
  );
}

/** One note for the whole household, saved with its own button. */
export function HouseholdNote() {
  const { logistics, pending, message, save } = useRsvp();
  const [notes, setNotes] = useState(logistics.notes);
  const dirty = notes.trim() !== logistics.notes.trim();
  const own = message?.source === "notes" ? message : null;

  return (
    <form
      className="mt-6 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        save("notes", { logistics: { ...logistics, notes } });
      }}
    >
      <label htmlFor="inv-notes" className="text-base font-medium">
        {pl.invitation.notesLabel}
      </label>
      <textarea
        id="inv-notes"
        value={notes}
        maxLength={1000}
        rows={3}
        placeholder={pl.invitation.notesPlaceholder}
        onChange={(e) => setNotes(e.target.value)}
        className="mt-1.5 w-full rounded-lg border border-dwor-ink/25 bg-white/70 px-3.5 py-3 text-base text-dwor-ink placeholder:text-dwor-ink/55 focus-visible:border-dwor-moss focus-visible:ring-2 focus-visible:ring-dwor-moss/30 focus-visible:outline-none"
      />
      <Reveal show={dirty}>
        <div className="pt-2 text-center">
          <button type="submit" disabled={pending} className="inv-save">
            {pending ? pl.rsvp.saving : pl.invitation.saveNotes}
          </button>
        </div>
      </Reveal>
      <div aria-live="polite" className="text-center text-base">
        {own && (own.kind === "error" || !dirty) && (
          <p
            role={own.kind === "error" ? "alert" : undefined}
            className={`mt-2 font-medium ${own.kind === "ok" ? "text-dwor-moss" : "text-[#8a1c12]"}`}
          >
            {own.kind === "ok" ? pl.invitation.notesSaved : own.text}
          </p>
        )}
      </div>
    </form>
  );
}
