"use client";

import {
  Carrot,
  Check,
  Drumstick,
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
import { useRsvp, type Diet } from "./rsvp-context";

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

/**
 * After "yes": one tile per guest showing their diet (default: no
 * restrictions); tapping a tile opens a small dialog to pick another diet,
 * saved right away. When the invitation allows a companion, one more tile
 * adds (or edits) them.
 */
export function GuestDietTiles() {
  const { guests, plusOne, allowPlusOne, message, save } = useRsvp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [plusOneOpen, setPlusOneOpen] = useState(false);
  const editing = guests.find((g) => g.id === editingId) ?? null;
  const tiles = guests.length + (allowPlusOne ? 1 : 0);

  function choose(diet: Diet) {
    if (!editing) return;
    setEditingId(null);
    if (diet === editing.diet) return;
    save("diet", {
      guests: guests.map((g) => (g.id === editing.id ? { ...g, diet } : g)),
    });
  }

  const error =
    message &&
    (message.source === "diet" || message.source === "plusOne") &&
    message.kind === "error"
      ? message
      : null;
  const plusOneName = plusOne
    ? [plusOne.firstName, plusOne.lastName].filter(Boolean).join(" ")
    : "";
  const PlusOneIcon = plusOne ? DIET_ICONS[plusOne.diet] : UserPlus;

  return (
    <div className="mt-5">
      <p className="text-sm text-dwor-ink/70 italic">
        {pl.invitation.dietHint}
      </p>
      <ul
        className={`mt-2.5 grid gap-2.5 ${tiles > 1 ? "grid-cols-2" : "mx-auto max-w-[13rem] grid-cols-1"}`}
      >
        {guests.map((g) => {
          const Icon = DIET_ICONS[g.diet];
          return (
            <li key={g.id}>
              <button
                type="button"
                onClick={() => setEditingId(g.id)}
                aria-label={pl.invitation.changeDiet(g.name)}
                className="inv-tile"
              >
                <Pencil className="inv-tile-edit" aria-hidden="true" />
                <span className="inv-tile-icon" aria-hidden="true">
                  <Icon key={g.diet} />
                </span>
                <span className="text-lg leading-tight font-medium text-balance">
                  {g.name}
                </span>
                <span className="text-sm text-dwor-ink/70">
                  {pl.invitation.diets[g.diet]}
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
        open={editing !== null}
        onOpenChange={(o) => !o && setEditingId(null)}
      >
        <DialogContent showCloseButton={false} className={dialogClass}>
          <DialogTitle className="inv-western text-center text-[1.6rem] leading-tight font-normal">
            {editing && pl.invitation.dietTitle(editing.name)}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {pl.invitation.dietHint}
          </DialogDescription>
          <DietOptions value={editing?.diet ?? "standard"} onSelect={choose} />
          <button
            type="button"
            onClick={() => setEditingId(null)}
            className={closeLink}
          >
            {pl.common.close}
          </button>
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
