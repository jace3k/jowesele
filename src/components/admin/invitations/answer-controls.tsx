"use client";

import { cn } from "cn";
import {
  CircleCheck,
  CircleDashed,
  CircleX,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useId, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveAnswer } from "@/app/admin/(panel)/zaproszenia/actions";
import { adminButton, adminControl } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { pl } from "@/content/pl";
import type { Diet, GuestStatus } from "@/lib/admin/invitations";
import type { AdminAnswerInput } from "@/lib/validation/invitation-admin";
import { Field, nightLabel } from "./invitation-form";

const t = pl.admin.invitations;
const a = t.answers;

/*
 * Controls of the "Odpowiedzi" tab. Values come from the server; every change
 * saves only what it touches, so a page left open never overwrites answers
 * the guests have sent in the meantime.
 */

/** Saves one change and reports it; on failure the old value comes back. */
async function commit(invitationId: string, change: AdminAnswerInput) {
  try {
    if ((await saveAnswer(invitationId, change)).ok) {
      toast.success(pl.admin.autosave.saved, { id: "answer-saved" });
      return true;
    }
  } catch {
    // Reported below.
  }
  toast.error(t.actionFailed);
  return false;
}

const PRESENCE = [
  {
    status: "attending",
    Icon: CircleCheck,
    on: "border-success-border bg-success-soft text-success",
  },
  {
    status: "declined",
    Icon: CircleX,
    on: "border-destructive-border bg-destructive-soft text-destructive",
  },
  {
    status: "pending",
    Icon: CircleDashed,
    on: "border-border bg-muted text-foreground",
  },
] as const;

/** One guest's answer for one event. */
export function PresenceControl({
  invitationId,
  guestId,
  eventId,
  label,
  value,
}: {
  invitationId: string;
  guestId: string;
  eventId: string;
  /** Guest and event, for screen readers. */
  label: string;
  value: GuestStatus;
}) {
  const [status, setStatus] = useOptimistic(value);
  const [, startTransition] = useTransition();
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {PRESENCE.map(({ status: s, Icon, on }) => {
        const selected = s === status;
        return (
          <button
            key={s}
            type="button"
            aria-pressed={selected}
            onClick={() => {
              if (selected) return;
              startTransition(async () => {
                setStatus(s);
                await commit(invitationId, {
                  type: "presence",
                  guestId,
                  eventId,
                  status: s,
                });
              });
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              "h-11 md:h-9",
              selected
                ? cn(on, "font-medium")
                : "border-border text-muted-foreground hover:bg-muted/60",
            )}
          >
            <Icon aria-hidden className="size-4 shrink-0" />
            {s === "pending" ? a.pendingShort : t.guestStatus[s]}
          </button>
        );
      })}
    </div>
  );
}

/** Sets every guest's answer for every invited event. */
export function PresenceAllButtons({ invitationId }: { invitationId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-wrap gap-2">
      {(["attending", "declined"] as const).map((status) => (
        <Button
          key={status}
          type="button"
          variant="outline"
          className={adminButton}
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await commit(invitationId, { type: "presenceAll", status });
            })
          }
        >
          {status === "attending" ? (
            <CircleCheck aria-hidden className="text-success" />
          ) : (
            <CircleX aria-hidden className="text-destructive" />
          )}
          {status === "attending" ? a.allAttending : a.allDeclined}
        </Button>
      ))}
    </div>
  );
}

/** A select over `labels`, with an optional "no answer" choice (null). */
function ChoiceSelect<K extends string>({
  id,
  labels,
  value,
  noneLabel,
  onChange,
}: {
  id: string;
  labels: Record<K, string>;
  value: K | null;
  noneLabel?: string;
  onChange: (value: K | null) => void;
}) {
  return (
    <Select
      value={value ?? "none"}
      onValueChange={(v) => onChange(v === "none" ? null : (v as K))}
    >
      <SelectTrigger id={id} className={cn(adminControl, "w-full min-w-0")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {noneLabel && (
          <SelectItem value="none" className="min-h-11 md:min-h-8">
            {noneLabel}
          </SelectItem>
        )}
        {(Object.keys(labels) as K[]).map((k) => (
          <SelectItem key={k} value={k} className="min-h-11 md:min-h-8">
            {labels[k]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Free text saved on blur; follows the server value when that changes. */
function SavedText({
  id,
  value,
  maxLength,
  multiline = false,
  onSave,
}: {
  id: string;
  value: string;
  maxLength: number;
  multiline?: boolean;
  onSave: (text: string) => Promise<unknown>;
}) {
  const [seen, setSeen] = useState(value);
  const [text, setText] = useState(value);
  const [, startTransition] = useTransition();
  if (value !== seen) {
    setSeen(value);
    setText(value);
  }
  const props = {
    id,
    value: text,
    maxLength,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setText(e.target.value),
    onBlur: () => {
      if (text.trim() === value.trim()) return;
      startTransition(async () => {
        await onSave(text);
      });
    },
  };
  return multiline ? (
    <Textarea {...props} rows={3} className="text-base md:text-sm" />
  ) : (
    <Input {...props} autoComplete="off" className={adminControl} />
  );
}

/** Diet, allergies, high chair and notes of one guest. */
export function GuestPreferenceFields({
  invitationId,
  guestId,
  isChild,
  preferences,
}: {
  invitationId: string;
  guestId: string;
  isChild: boolean;
  preferences: {
    diet: Diet;
    allergies: string;
    needsHighChair: boolean;
    notes: string;
  };
}) {
  const uid = useId();
  const [prefs, setPrefs] = useOptimistic(
    preferences,
    (cur, patch: Partial<typeof preferences>) => ({ ...cur, ...patch }),
  );
  const [, startTransition] = useTransition();
  const save = (patch: Partial<typeof preferences>) =>
    startTransition(async () => {
      setPrefs(patch);
      await commit(invitationId, { type: "guest", guestId, patch });
    });
  const saveText = (patch: Partial<typeof preferences>) =>
    commit(invitationId, { type: "guest", guestId, patch });

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Field id={`${uid}diet`} label={a.diet}>
        {({ id }) => (
          <ChoiceSelect<Diet>
            id={id}
            labels={pl.rsvp.diets}
            value={prefs.diet}
            onChange={(diet) => diet && save({ diet })}
          />
        )}
      </Field>
      <Field id={`${uid}allergies`} label={a.allergies}>
        {({ id }) => (
          <SavedText
            id={id}
            value={preferences.allergies}
            maxLength={500}
            onSave={(allergies) => saveText({ allergies })}
          />
        )}
      </Field>
      <Field id={`${uid}notes`} label={a.guestNotes}>
        {({ id }) => (
          <SavedText
            id={id}
            value={preferences.notes}
            maxLength={1000}
            onSave={(notes) => saveText({ notes })}
          />
        )}
      </Field>
      {isChild && (
        <div className="flex min-h-11 items-center gap-3">
          <Switch
            id={`${uid}chair`}
            checked={prefs.needsHighChair}
            onCheckedChange={(needsHighChair) => save({ needsHighChair })}
          />
          <Label htmlFor={`${uid}chair`}>{a.highChair}</Label>
        </div>
      )}
    </div>
  );
}

type Transport = keyof typeof pl.rsvp.transports;

const SEATS = Object.fromEntries(
  Array.from({ length: 8 }, (_, i) => [String(i + 1), String(i + 1)]),
) as Record<string, string>;

/** Hotel, transport and the note of the whole household. */
export function LogisticsFields({
  invitationId,
  nightOptions,
  presetShown,
  logistics,
}: {
  invitationId: string;
  /** Nights around the invited events (YYYY-MM-DD). */
  nightOptions: string[];
  /** The hotel values are the couple's preset: the guests haven't answered. */
  presetShown: boolean;
  logistics: {
    needsAccommodation: boolean;
    nights: string[];
    transport: Transport | null;
    rideSeatsOffered: number | null;
    notes: string;
  };
}) {
  const uid = useId();
  const [l, setL] = useOptimistic(
    logistics,
    (cur, patch: Partial<typeof logistics>) => ({ ...cur, ...patch }),
  );
  const [, startTransition] = useTransition();
  const save = (patch: Partial<typeof logistics>) =>
    startTransition(async () => {
      setL(patch);
      await commit(invitationId, { type: "logistics", patch });
    });

  return (
    <div className="grid gap-6">
      <div className="grid gap-4">
        <div className="flex items-start gap-3">
          <Switch
            id={`${uid}hotel`}
            checked={l.needsAccommodation}
            onCheckedChange={(needsAccommodation) =>
              save({ needsAccommodation })
            }
            className="mt-0.5"
          />
          <div className="grid gap-0.5">
            <Label htmlFor={`${uid}hotel`}>{pl.rsvp.needsAccommodation}</Label>
            {presetShown && (
              <p className="text-xs text-muted-foreground">{a.presetShown}</p>
            )}
          </div>
        </div>
        {l.needsAccommodation && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium">{a.nights}</legend>
            {nightOptions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t.form.defaultNightsNoEvents}
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {nightOptions.map((night) => (
                  <label
                    key={night}
                    className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 has-data-checked:border-primary has-data-checked:bg-accent"
                  >
                    <Checkbox
                      checked={l.nights.includes(night)}
                      onCheckedChange={(on) =>
                        save({
                          nights: on
                            ? [...l.nights, night]
                            : l.nights.filter((n) => n !== night),
                        })
                      }
                    />
                    <span className="text-sm">{nightLabel(night)}</span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field id={`${uid}transport`} label={a.transport}>
          {({ id }) => (
            <ChoiceSelect<Transport>
              id={id}
              labels={pl.rsvp.transports}
              value={l.transport}
              noneLabel={t.guestStatus.pending}
              onChange={(transport) => save({ transport })}
            />
          )}
        </Field>
        {l.transport === "offer_ride" && (
          <Field id={`${uid}seats`} label={pl.rsvp.rideSeats}>
            {({ id }) => (
              <ChoiceSelect<string>
                id={id}
                labels={SEATS}
                value={
                  l.rideSeatsOffered === null
                    ? null
                    : String(l.rideSeatsOffered)
                }
                noneLabel={a.none}
                onChange={(n) =>
                  save({ rideSeatsOffered: n === null ? null : Number(n) })
                }
              />
            )}
          </Field>
        )}
      </div>

      <Field id={`${uid}notes`} label={a.householdNotes}>
        {({ id }) => (
          <SavedText
            id={id}
            value={logistics.notes}
            maxLength={1000}
            multiline
            onSave={(notes) =>
              commit(invitationId, { type: "logistics", patch: { notes } })
            }
          />
        )}
      </Field>
    </div>
  );
}

/** Adds the companion the invitation allows. */
export function AddPlusOneForm({ invitationId }: { invitationId: string }) {
  const uid = useId();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <form
      noValidate
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!firstName.trim()) {
          setError(true);
          return;
        }
        startTransition(async () => {
          await commit(invitationId, {
            type: "addPlusOne",
            firstName,
            lastName,
          });
        });
      }}
    >
      <h3 className="font-medium">{t.form.plusOne}</h3>
      <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field
          id={`${uid}first`}
          label={t.form.firstName}
          error={error ? pl.invitation.plusOne.nameRequired : undefined}
        >
          {(aria) => (
            <Input
              {...aria}
              value={firstName}
              maxLength={80}
              autoComplete="off"
              className={adminControl}
              onChange={(e) => {
                setFirstName(e.target.value);
                setError(false);
              }}
            />
          )}
        </Field>
        <Field id={`${uid}last`} label={t.form.lastName}>
          {(aria) => (
            <Input
              {...aria}
              value={lastName}
              maxLength={80}
              autoComplete="off"
              className={adminControl}
              onChange={(e) => setLastName(e.target.value)}
            />
          )}
        </Field>
        <Button
          type="submit"
          variant="outline"
          className={cn(adminButton, "sm:mt-5 sm:justify-self-start")}
          disabled={pending}
        >
          <UserPlus aria-hidden />
          {a.addPlusOne}
        </Button>
      </div>
    </form>
  );
}

export function RemovePlusOneButton({
  invitationId,
  name,
}: {
  invitationId: string;
  name: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="ghost"
      className={cn(adminButton, "text-destructive hover:text-destructive")}
      aria-label={t.form.removeGuest(name)}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await commit(invitationId, { type: "removePlusOne" });
        })
      }
    >
      <Trash2 aria-hidden />
      {a.removePlusOne}
    </Button>
  );
}
