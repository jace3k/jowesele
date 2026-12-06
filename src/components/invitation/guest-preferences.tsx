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
  User,
  Sprout,
  Sun,
  UserPlus,
  Utensils,
  WheatOff,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { pl } from "@/content/pl";
import {
  nightsWindowFromDays,
  parseNights,
  serializeNights,
} from "@/lib/accommodation-nights";
import { invitationSerif, invitationWestern } from "./fonts";
import { Reveal } from "./reveal";
import {
  useRsvp,
  type Diet,
  type RsvpFormGuest,
  type Status,
} from "./rsvp-context";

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

type Step = "name" | "diet" | "events" | "hotel";
const STEPS: { id: Step; Icon: LucideIcon }[] = [
  { id: "name", Icon: User },
  { id: "diet", Icon: Utensils },
  { id: "events", Icon: CalendarCheck },
  { id: "hotel", Icon: BedDouble },
];

/** One icon per event, in order: ceremony, party, poprawiny. */
const EVENT_ICONS: LucideIcon[] = [Church, PartyPopper, Sun];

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

const weekdayOf = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay(); // 0 = Sunday

/** "Noc z niedzieli na poniedziałek" for the night starting on `iso`. */
function nightLabel(iso: string) {
  const t = pl.invitation.wizard;
  const day = weekdayOf(iso);
  return t.nightLabel(t.weekdaysFrom[day]!, t.weekdaysTo[(day + 1) % 7]!);
}

/**
 * The nights around the events as one centred row of day cells (a day
 * before the first event to a day after the last). Event days are marked;
 * a chosen night is spelled out below ("Noc z niedzieli na poniedziałek").
 */
function NightPicker({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (days: string[]) => void;
}) {
  const { events } = useRsvp();
  const t = pl.invitation.wizard;
  const eventDays = new Set(events.map((e) => e.day));
  const days = nightsWindowFromDays([...eventDays]);
  if (days.length === 0) return null;

  const toggle = (d: string) =>
    onChange(
      selected.includes(d) ? selected.filter((x) => x !== d) : [...selected, d],
    );
  const chosen = days.filter((d) => selected.includes(d));

  return (
    <fieldset className="mt-1 grid gap-2.5">
      <legend className="mb-1 w-full text-center text-base font-medium">
        {t.nightsLead}
      </legend>
      <div className="flex flex-wrap justify-center gap-1.5">
        {days.map((d) => {
          const day = d.split("-")[2];
          const on = selected.includes(d);
          return (
            <button
              key={d}
              type="button"
              aria-pressed={on}
              aria-label={nightLabel(d)}
              onClick={() => toggle(d)}
              className="inv-diet-option h-[4.5rem] w-[3.6rem] shrink-0 text-center"
              style={{
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 0,
                minHeight: 0,
                padding: "0.6rem 0",
              }}
            >
              <span className="text-sm leading-none text-dwor-ink/70">
                {t.weekdaysShort[weekdayOf(d)]}
              </span>
              <span className="text-2xl leading-none font-medium">
                {Number(day)}
              </span>
            </button>
          );
        })}
      </div>
      {chosen.length > 0 && (
        <ul className="grid gap-0.5 text-center text-base font-medium">
          {chosen.map((d) => (
            <li key={d}>{nightLabel(d)}</li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}

/** What the wizard edits: one person's diet and event answers. */
type Subject = {
  title: string;
  diet: Diet;
  answers: Record<string, Status | null>;
  /** Return false when the change was refused (the wizard shows `nameStep`). */
  onDiet: (diet: Diet) => boolean | void;
  onAnswers: (answers: Record<string, Status | null>) => boolean | void;
  /** The last attended event can't be switched off (that would be "no"). */
  protectLast: boolean;
  /** Where hotel changes and errors are reported. */
  source: "guest" | "plusOne";
  /** An extra first step (the companion's name). */
  nameStep?: ReactNode;
};

/**
 * One person's settings as a wizard (diet, events, hotel; the companion
 * also gets a first "name" step). The steps are tabs, so the guest can jump
 * between them freely; every choice is saved right away.
 */
function SubjectWizard({
  subject,
  onClose,
}: {
  subject: Subject;
  onClose: () => void;
}) {
  const { events, guests, logistics, message, prefs, save } = useRsvp();
  const steps = STEPS.filter(
    (s) =>
      (s.id !== "name" || subject.nameStep) &&
      (s.id !== "diet" || prefs.diet) &&
      (s.id !== "hotel" || prefs.accommodation),
  );
  const [step, setStep] = useState<Step>(steps[0]!.id);
  const [lastHint, setLastHint] = useState(false);
  const index = steps.findIndex((s) => s.id === step);
  const t = pl.invitation.wizard;
  const { answers, diet, source } = subject;

  const attending = events.filter((e) => answers[e.id] === "attending");

  function toggleEvent(eventId: string) {
    const on = answers[eventId] === "attending";
    if (on && attending.length === 1 && subject.protectLast) {
      setLastHint(true);
      return;
    }
    setLastHint(false);
    const ok = subject.onAnswers({
      ...answers,
      [eventId]: on ? "declined" : "attending",
    });
    if (ok === false) setStep("name");
  }

  function setHotel(needsAccommodation: boolean) {
    if (needsAccommodation === logistics.needsAccommodation) return;
    save(source, { logistics: { ...logistics, needsAccommodation } });
  }

  const error = message?.source === source && message.kind === "error";

  return (
    <>
      <DialogTitle className="inv-western text-center text-[1.6rem] leading-tight font-normal">
        {subject.title}
      </DialogTitle>
      <DialogDescription className="sr-only">
        {pl.invitation.tilesHint}
      </DialogDescription>

      <div
        role="tablist"
        aria-label={t.stepsLabel}
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}
      >
        {steps.map(({ id, Icon }) => (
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
        {step === "name" && subject.nameStep}

        {step === "diet" && (
          <DietOptions
            value={diet}
            onSelect={(d) => {
              if (d === diet) return;
              if (subject.onDiet(d) === false) setStep("name");
            }}
            compact
          />
        )}

        {step === "events" && (
          <>
            <p className="text-center text-base text-dwor-ink/75 italic">
              {t.eventsLead(subject.title)}
            </p>
            {events.map((e, i) => (
              <ChoiceRow
                key={e.id}
                selected={answers[e.id] === "attending"}
                Icon={EVENT_ICONS[i] ?? CalendarCheck}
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
              selected={!logistics.needsAccommodation}
              Icon={House}
              label={t.hotelNo}
              onClick={() => setHotel(false)}
            />
            <ChoiceRow
              selected={logistics.needsAccommodation}
              Icon={Hotel}
              label={t.hotelYes}
              onClick={() => setHotel(true)}
            />
            {logistics.needsAccommodation && (
              <NightPicker
                selected={parseNights(logistics.accommodationNights)}
                onChange={(days) =>
                  save(source, {
                    logistics: {
                      ...logistics,
                      accommodationNights: serializeNights(days),
                    },
                  })
                }
              />
            )}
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
          onClick={() => setStep(steps[index - 1]!.id)}
          className={`inv-wiz-nav ${index === 0 ? "invisible" : ""}`}
          disabled={index === 0}
        >
          <ChevronLeft aria-hidden="true" />
          {t.back}
        </button>
        {index < steps.length - 1 ? (
          <button
            type="button"
            onClick={() => setStep(steps[index + 1]!.id)}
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

function GuestWizard({
  guestId,
  onClose,
}: {
  guestId: string;
  onClose: () => void;
}) {
  const { events, guests, save } = useRsvp();
  const guest = guests.find((g) => g.id === guestId);
  if (!guest) return null;

  function patch(p: Partial<RsvpFormGuest>) {
    save("guest", {
      guests: guests.map((g) => (g.id === guestId ? { ...g, ...p } : g)),
    });
  }
  const othersAttend = guests.some(
    (g) =>
      g.id !== guestId && events.some((e) => g.answers[e.id] === "attending"),
  );

  return (
    <SubjectWizard
      onClose={onClose}
      subject={{
        title: guest.name,
        diet: guest.diet,
        answers: guest.answers,
        onDiet: (diet) => patch({ diet }),
        onAnswers: (answers) => patch({ answers }),
        protectLast: !othersAttend,
        source: "guest",
      }}
    />
  );
}

/**
 * The companion: a name step first, then the same steps as a guest. Nothing
 * is saved until a first name is given; after that every change saves.
 */
function PlusOneWizard({ onClose }: { onClose: () => void }) {
  const { events, guests, plusOne, save } = useRsvp();
  const t = pl.invitation.plusOne;
  const many = guests.length > 1;
  const [firstName, setFirstName] = useState(plusOne?.firstName ?? "");
  const [lastName, setLastName] = useState(plusOne?.lastName ?? "");
  const [diet, setDiet] = useState<Diet>(plusOne?.diet ?? "standard");
  // A new companion starts with the events the guests attend.
  const [answers, setAnswers] = useState<Record<string, Status | null>>(
    () =>
      plusOne?.answers ??
      Object.fromEntries(
        events.map((e) => [
          e.id,
          guests.some((g) => g.answers[e.id] === "attending")
            ? "attending"
            : "declined",
        ]),
      ),
  );
  const [error, setError] = useState(false);

  function commit(next: {
    diet: Diet;
    answers: Record<string, Status | null>;
  }) {
    if (!firstName.trim()) {
      setError(true);
      return false;
    }
    save("plusOne", {
      plusOne: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        ...next,
      },
    });
  }

  const nameStep = (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (commit({ diet, answers }) !== false) onClose();
      }}
      className="grid gap-3"
    >
      <p className="text-center text-base text-dwor-ink/75 italic">
        {t.lead(many)}
      </p>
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
      <div className="grid gap-1 text-center">
        <button type="submit" className="inv-save">
          {t.save}
        </button>
        {plusOne && (
          <button
            type="button"
            onClick={() => {
              save("plusOne", { plusOne: null });
              onClose();
            }}
            className={closeLink}
          >
            {t.remove(many)}
          </button>
        )}
      </div>
    </form>
  );

  return (
    <SubjectWizard
      onClose={onClose}
      subject={{
        title: t.title,
        diet,
        answers,
        onDiet: (d) => {
          setDiet(d);
          return commit({ diet: d, answers });
        },
        onAnswers: (a) => {
          setAnswers(a);
          return commit({ diet, answers: a });
        },
        protectLast: false,
        source: "plusOne",
        nameStep,
      }}
    />
  );
}

/**
 * After "yes": one tile per guest summarising diet, events and hotel;
 * tapping a tile opens the wizard to change any of them. When the invitation
 * allows a companion, one more tile adds (or edits) them.
 */
export function GuestDietTiles() {
  const { events, guests, logistics, plusOne, allowPlusOne, message, prefs } =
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
                <span className="text-lg leading-tight font-medium text-balance">
                  {g.name}
                </span>
                <span className="inv-tile-icons">
                  {prefs.diet && (
                    <StatusIcon
                      key={g.diet}
                      Icon={DietIcon}
                      label={pl.invitation.diets[g.diet]}
                    />
                  )}
                  {events.map((e, i) => (
                    <StatusIcon
                      key={e.id}
                      Icon={EVENT_ICONS[i] ?? CalendarCheck}
                      off={g.answers[e.id] !== "attending"}
                      label={`${e.name}: ${g.answers[e.id] === "attending" ? t.yes : t.no}`}
                    />
                  ))}
                  {prefs.accommodation && (
                    <StatusIcon
                      Icon={BedDouble}
                      off={!logistics.needsAccommodation}
                      label={
                        logistics.needsAccommodation
                          ? t.hotelTileYes
                          : t.hotelTileNo
                      }
                    />
                  )}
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
              aria-label={
                plusOne
                  ? pl.invitation.changeGuest(plusOneName)
                  : pl.invitation.plusOne.title
              }
              className="inv-tile"
              data-add={plusOne ? undefined : true}
            >
              {plusOne ? (
                <>
                  <span className="text-lg leading-tight font-medium text-balance">
                    {plusOneName}
                  </span>
                  <span className="inv-tile-icons">
                    {prefs.diet && (
                      <StatusIcon
                        key={plusOne.diet}
                        Icon={DIET_ICONS[plusOne.diet]}
                        label={pl.invitation.diets[plusOne.diet]}
                      />
                    )}
                    {events.map((e, i) => (
                      <StatusIcon
                        key={e.id}
                        Icon={EVENT_ICONS[i] ?? CalendarCheck}
                        off={plusOne.answers[e.id] !== "attending"}
                        label={`${e.name}: ${plusOne.answers[e.id] === "attending" ? t.yes : t.no}`}
                      />
                    ))}
                    {prefs.accommodation && (
                      <StatusIcon
                        Icon={BedDouble}
                        off={!logistics.needsAccommodation}
                        label={
                          logistics.needsAccommodation
                            ? t.hotelTileYes
                            : t.hotelTileNo
                        }
                      />
                    )}
                  </span>
                  <span className="text-xs tracking-[0.15em] text-dwor-moss uppercase">
                    {pl.invitation.plusOne.badge}
                  </span>
                </>
              ) : (
                <>
                  <span className="inv-tile-icon" aria-hidden="true">
                    <UserPlus />
                  </span>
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
              <PlusOneWizard onClose={() => setPlusOneOpen(false)} />
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

/** One note for the whole household, saved with its own button. */
export function HouseholdNote() {
  const { logistics, pending, message, prefs, save } = useRsvp();
  const [notes, setNotes] = useState(logistics.notes);
  const dirty = notes.trim() !== logistics.notes.trim();
  const own = message?.source === "notes" ? message : null;
  if (!prefs.notes) return null;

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
