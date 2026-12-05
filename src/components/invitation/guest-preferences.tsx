"use client";

import {
  Carrot,
  Check,
  Drumstick,
  Pencil,
  Sprout,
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

/**
 * After "yes": one tile per guest showing their diet (default: no
 * restrictions); tapping a tile opens a small dialog to pick another diet,
 * saved right away.
 */
export function GuestDietTiles() {
  const { guests, message, save } = useRsvp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = guests.find((g) => g.id === editingId) ?? null;
  const many = guests.length > 1;

  function choose(diet: Diet) {
    if (!editing) return;
    setEditingId(null);
    if (diet === editing.diet) return;
    save(
      "diet",
      guests.map((g) => (g.id === editing.id ? { ...g, diet } : g)),
    );
  }

  const error =
    message?.source === "diet" && message.kind === "error" ? message : null;

  return (
    <div className="mt-5">
      <p className="text-sm text-dwor-ink/70 italic">
        {pl.invitation.dietHint}
      </p>
      <ul
        className={`mt-2.5 grid gap-2.5 ${many ? "grid-cols-2" : "mx-auto max-w-[13rem] grid-cols-1"}`}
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
        <DialogContent
          showCloseButton={false}
          className={`${invitationSerif.variable} ${invitationWestern.variable} inv-dialog inv-sheet`}
        >
          <DialogTitle className="inv-western text-center text-[1.6rem] leading-tight font-normal">
            {editing && pl.invitation.dietTitle(editing.name)}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {pl.invitation.dietHint}
          </DialogDescription>
          <div className="grid gap-2">
            {DIETS.map((d) => {
              const Icon = DIET_ICONS[d];
              const selected = editing?.diet === d;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => choose(d)}
                  className="inv-diet-option"
                >
                  <span className="inv-tile-icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="flex-1 text-left">
                    <span className="block text-lg font-medium">
                      {pl.invitation.diets[d]}
                    </span>
                    {d === "other" && (
                      <span className="block text-sm text-dwor-ink/70">
                        {pl.invitation.dietOtherHint}
                      </span>
                    )}
                  </span>
                  {selected && (
                    <Check className="size-5 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setEditingId(null)}
            className="mx-auto inline-flex min-h-11 items-center px-4 text-base text-dwor-ink/70 underline decoration-dwor-ink/25 underline-offset-4 hover:text-dwor-ink"
          >
            {pl.common.close}
          </button>
        </DialogContent>
      </Dialog>
    </div>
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
        save("notes", undefined, { ...logistics, notes });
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
