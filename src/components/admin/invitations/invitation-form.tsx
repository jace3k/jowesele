"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { adminButton, adminControl } from "@/components/admin/controls";
import { useAutoSave } from "@/components/admin/use-autosave";
import { cn } from "cn";
import {
  createInvitation,
  updateInvitation,
  type SaveInvitationResult,
} from "@/app/admin/(panel)/zaproszenia/actions";
import { Badge } from "@/components/ui/badge";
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
import { nightsWindowFromDays } from "@/lib/accommodation-nights";
import { formatDayMonth, formatWeekday } from "@/lib/dates";
import type { InvitationGroup } from "@/lib/admin/invitations";
import {
  adminInvitationSchema,
  fieldErrors,
} from "@/lib/validation/invitation-admin";
import { GroupDot } from "./group-colors";
import {
  emptyGuest,
  type InvitationFormGuest,
  type InvitationFormValues,
} from "./form-values";

const t = pl.admin.invitations;
const f = t.form;
/** Radix Select can't hold "": the "no hotel" option's value. */
const NO_HOTEL = "none";
/** Same for "no group". */
const NO_GROUP_VALUE = "none";

type Row = InvitationFormGuest & { key: string };

let keySeq = 0;
const withKey = (g: InvitationFormGuest): Row => ({
  ...g,
  key: g.id ?? `new-${++keySeq}`,
});

type FormValues = InvitationFormValues & { guests: Row[] };

/** A YYYY-MM-DD day as a Date at Warsaw noon, for the pl-PL formatters. */
const noon = (iso: string) => new Date(`${iso}T12:00:00Z`);
const nextDay = (iso: string) =>
  new Date(Date.parse(`${iso}T12:00:00Z`) + 86_400_000);
/** "piątek, 4 września → sobota" */
export const nightLabel = (iso: string) =>
  f.defaultNight(
    `${formatWeekday(noon(iso))}, ${formatDayMonth(noon(iso))}`,
    formatWeekday(nextDay(iso)),
  );

/** Server payload for the current form values. */
function toPayload(values: FormValues, withIds = true) {
  return {
    displayName: values.displayName,
    salutation: values.salutation,
    maxGuests: values.maxGuests,
    allowPlusOne: values.allowPlusOne,
    showDiet: values.showDiet,
    showAccommodation: values.showAccommodation,
    showNotes: values.showNotes,
    notesAdmin: values.notesAdmin,
    groupId: values.groupId,
    eventIds: values.eventIds,
    accommodationId: values.accommodationId,
    defaultNeedsAccommodation: values.defaultNeedsAccommodation,
    defaultAccommodationNights: values.defaultNeedsAccommodation
      ? values.defaultAccommodationNights
      : [],
    guests: values.guests.map((g) => ({
      ...(withIds && g.id && { id: g.id }),
      firstName: g.firstName,
      lastName: g.lastName,
      isChild: g.isChild,
      childAge: g.childAge,
      email: g.email,
      phone: g.phone,
    })),
  };
}

/** Change detection ignores guest ids, which are only assigned by the first save. */
const signature = (values: FormValues) =>
  JSON.stringify(toPayload(values, false));

export function Field({
  id,
  label,
  hint,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: (aria: {
    id: string;
    "aria-invalid"?: true;
    "aria-describedby"?: string;
  }) => ReactNode;
}) {
  const describedBy =
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div className={cn("grid min-w-0 content-start gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        ...(error && { "aria-invalid": true as const }),
        "aria-describedby": describedBy,
      })}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function Section({
  title,
  hint,
  children,
  action,
  flush = false,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
  action?: ReactNode;
  /** Nested panels run edge to edge, split by thin gaps of the muted frame. */
  flush?: boolean;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border bg-card shadow-xs",
        flush && "overflow-hidden",
      )}
    >
      <header className="flex flex-wrap items-end justify-between gap-2 border-b px-4 py-3 md:px-5">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        </div>
        {action}
      </header>
      <div
        className={cn(
          "grid grid-cols-[minmax(0,1fr)]",
          flush ? "gap-1 bg-muted/50" : "gap-5 p-4 md:p-5",
        )}
      >
        {children}
      </div>
    </section>
  );
}

/** One guest preference: its on/off switch plus every setting that belongs to it. */
function PrefBlock({
  id,
  label,
  hint,
  checked,
  onCheckedChange,
  settings,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onCheckedChange: (on: boolean) => void;
  settings?: ReactNode;
}) {
  return (
    <div className="grid gap-4 bg-card px-4 py-4 md:px-5">
      <div className="flex items-start gap-3">
        <Switch
          id={id}
          checked={checked}
          onCheckedChange={onCheckedChange}
          aria-describedby={`${id}-hint`}
          className="mt-0.5"
        />
        <div className="grid gap-0.5">
          <Label htmlFor={id} className="text-base font-semibold">
            {label}
          </Label>
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            {hint}
          </p>
        </div>
      </div>
      {settings && <div className="grid gap-5 md:pl-11">{settings}</div>}
    </div>
  );
}

/** Create / edit form for one invitation and its guests. */
export function InvitationForm({
  invitationId,
  initial,
  events,
  hotels,
  groups,
  toolbar,
  answered = false,
}: {
  /** The couple's invitation groups (admin-only grouping). */
  groups: InvitationGroup[];
  invitationId?: string;
  /** The guests already saved their own hotel answer: presets no longer apply. */
  answered?: boolean;
  /** Extra actions shown in the page header, left of the save button. */
  toolbar?: ReactNode;
  initial: InvitationFormValues;
  /** `day`: the event's Warsaw calendar day (YYYY-MM-DD). */
  events: { id: string; name: string; when: string; day: string }[];
  /** The couple's accommodation list, for the hotel shown on the invitation. */
  hotels: { id: string; name: string; address: string | null }[];
}) {
  const router = useRouter();
  const uid = useId();
  // Save/delete render in the page header's actions slot, outside this form.
  const actionsSlot = useSyncExternalStore(
    () => () => {},
    () => document.getElementById("admin-page-actions"),
    () => null,
  );
  const [values, setValues] = useState(() => ({
    ...initial,
    guests: initial.guests.map(withKey),
  }));
  const valuesRef = useRef(values);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<
    "idle" | "invalid" | "notFound" | "failed"
  >("idle");
  const [pending, startTransition] = useTransition();

  // Existing invitations save on blur / on discrete changes; no save button.
  const autosave = useAutoSave(
    values,
    signature,
    async (current: typeof values) => {
      if (!invitationId) return false;
      const payload = toPayload(current);
      const local = adminInvitationSchema.safeParse(payload);
      if (!local.success) {
        setErrors(fieldErrors(local.error));
        setStatus("invalid");
        toast.error(pl.admin.autosave.invalid);
        return false;
      }
      const res = await updateInvitation(invitationId, payload);
      if (!res.ok) {
        setErrors(res.error === "invalid" ? res.fields : {});
        setStatus(res.error);
        toast.error(
          res.error === "invalid"
            ? pl.admin.autosave.invalid
            : pl.admin.invitations.form.notFound,
        );
        return false;
      }
      setErrors({});
      setStatus("idle");
      // New rows now exist in the DB: adopt their ids (matched by row key).
      const ids = new Map(
        current.guests.map((g, i) => [g.key, res.guestIds[i]] as const),
      );
      const next = {
        ...valuesRef.current,
        guests: valuesRef.current.guests.map((g) => ({
          ...g,
          id: g.id ?? ids.get(g.key),
        })),
      };
      valuesRef.current = next;
      setValues(next);
      return true;
    },
  );

  const apply = (next: typeof values, commit: boolean) => {
    valuesRef.current = next;
    setValues(next);
    setStatus("idle");
    if (commit && invitationId) void autosave(next);
  };
  /** `commit`: discrete controls (switch, select, add/remove) save at once. */
  const set = <K extends keyof typeof values>(
    key: K,
    value: (typeof values)[K],
    commit = false,
  ) => apply({ ...valuesRef.current, [key]: value }, commit);
  const setGuest = (i: number, patch: Partial<Row>, commit = false) =>
    set(
      "guests",
      valuesRef.current.guests.map((g, j) =>
        j === i ? { ...g, ...patch } : g,
      ),
      commit,
    );
  const moveGuest = (i: number, by: -1 | 1) => {
    const next = [...valuesRef.current.guests];
    const [g] = next.splice(i, 1);
    if (g) next.splice(i + by, 0, g);
    set("guests", next, true);
  };

  const err = (path: string) => errors[path];

  // Nights the guests could pick for the invited events.
  const invitedDays = events
    .filter((ev) => values.eventIds.includes(ev.id))
    .map((ev) => ev.day);
  const nights = nightsWindowFromDays(invitedDays);
  const setDefaultHotel = (on: boolean) =>
    apply(
      {
        ...valuesRef.current,
        defaultNeedsAccommodation: on,
        // First switch-on: preselect the nights after each event.
        defaultAccommodationNights:
          on && valuesRef.current.defaultAccommodationNights.length === 0
            ? [...new Set(invitedDays)].sort()
            : valuesRef.current.defaultAccommodationNights,
      },
      true,
    );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (invitationId) return; // autosaved
    const payload = toPayload(values);

    const local = adminInvitationSchema.safeParse(payload);
    if (!local.success) {
      setErrors(fieldErrors(local.error));
      setStatus("invalid");
      focusFirstError();
      return;
    }

    startTransition(async () => {
      let res: SaveInvitationResult;
      try {
        res = await createInvitation(payload);
      } catch {
        setStatus("failed");
        return;
      }
      if (!res.ok) {
        setErrors(res.error === "invalid" ? res.fields : {});
        setStatus(res.error);
        if (res.error === "invalid") focusFirstError();
        return;
      }
      setErrors({});
      toast.success(pl.admin.autosave.saved);
      router.push(`/admin/zaproszenia/${res.id}`);
    });
  };

  const focusFirstError = () =>
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>(
          `#${CSS.escape(`${uid}form`)} [aria-invalid]`,
        )
        ?.focus(),
    );

  const fid = (name: string) => `${uid}${name}`;

  return (
    <form
      id={`${uid}form`}
      onSubmit={submit}
      onBlur={() => invitationId && void autosave(valuesRef.current)}
      noValidate
      className="flex flex-col gap-6"
      aria-busy={pending}
    >
      <Section title={f.details} hint={f.detailsHint}>
        <div className="grid gap-5 md:grid-cols-2">
          <Field
            id={fid("displayName")}
            label={f.displayName}
            hint={f.displayNameHint}
            error={err("displayName")}
          >
            {(a) => (
              <Input
                {...a}
                className={adminControl}
                value={values.displayName}
                onChange={(e) => set("displayName", e.target.value)}
                maxLength={120}
                autoComplete="off"
                required
              />
            )}
          </Field>
          <Field
            id={fid("salutation")}
            label={f.salutation}
            hint={f.salutationHint}
            error={err("salutation")}
          >
            {(a) => (
              <Input
                {...a}
                className={adminControl}
                value={values.salutation}
                onChange={(e) => set("salutation", e.target.value)}
                maxLength={160}
                autoComplete="off"
                required
              />
            )}
          </Field>
          <Field
            id={fid("maxGuests")}
            label={f.maxGuests}
            hint={f.maxGuestsHint}
            error={err("maxGuests")}
          >
            {(a) => (
              <Input
                {...a}
                className={cn(adminControl, "w-28")}
                type="number"
                inputMode="numeric"
                min={1}
                max={20}
                value={values.maxGuests}
                onChange={(e) => set("maxGuests", e.target.value)}
              />
            )}
          </Field>
          <div className="flex items-start gap-3 md:pt-6">
            <Switch
              id={fid("allowPlusOne")}
              checked={values.allowPlusOne}
              onCheckedChange={(v) => set("allowPlusOne", v, true)}
              aria-describedby={fid("allowPlusOne-hint")}
              className="mt-0.5"
            />
            <div className="grid gap-0.5">
              <Label htmlFor={fid("allowPlusOne")}>{f.allowPlusOne}</Label>
              <p
                id={fid("allowPlusOne-hint")}
                className="text-xs text-muted-foreground"
              >
                {f.allowPlusOneHint}
              </p>
            </div>
          </div>
          <Field
            id={fid("groupId")}
            label={f.group}
            hint={groups.length > 0 ? f.groupHint : f.noGroups}
            error={err("groupId")}
          >
            {(a) => (
              <Select
                value={values.groupId || NO_GROUP_VALUE}
                onValueChange={(v) =>
                  set("groupId", v === NO_GROUP_VALUE ? "" : v, true)
                }
                disabled={groups.length === 0}
              >
                <SelectTrigger {...a} className={cn(adminControl, "w-full")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    value={NO_GROUP_VALUE}
                    className="min-h-11 md:min-h-8"
                  >
                    {f.groupNone}
                  </SelectItem>
                  {groups.map((g) => (
                    <SelectItem
                      key={g.id}
                      value={g.id}
                      className="min-h-11 md:min-h-8"
                    >
                      <GroupDot color={g.color} />
                      {g.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Field>
        </div>

        <Field
          id={fid("notes")}
          label={f.notes}
          hint={f.notesHint}
          error={err("notesAdmin")}
        >
          {(a) => (
            <Textarea
              {...a}
              className="min-h-20 text-base md:text-sm"
              value={values.notesAdmin}
              onChange={(e) => set("notesAdmin", e.target.value)}
              maxLength={2000}
            />
          )}
        </Field>
      </Section>

      <Section title={f.events} hint={f.eventsHint}>
        <fieldset className="grid gap-2">
          <legend className="sr-only">{f.events}</legend>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {f.noEvents}{" "}
              <Link
                href="/admin/wydarzenia/nowe"
                className="font-medium text-foreground underline underline-offset-4"
              >
                {pl.admin.events.add}
              </Link>
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((ev) => {
                const checked = values.eventIds.includes(ev.id);
                return (
                  <label
                    key={ev.id}
                    className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 has-data-checked:border-primary has-data-checked:bg-accent"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v) =>
                        set(
                          "eventIds",
                          v
                            ? [...values.eventIds, ev.id]
                            : values.eventIds.filter((x) => x !== ev.id),
                          true,
                        )
                      }
                    />
                    <span className="grid">
                      <span className="text-sm font-medium">{ev.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {ev.when}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          {err("eventIds") && (
            <p className="text-sm text-destructive">{err("eventIds")}</p>
          )}
        </fieldset>
      </Section>

      <Section title={f.prefs} hint={f.prefsHint} flush>
        <PrefBlock
          id={fid("showDiet")}
          label={f.prefDiet}
          hint={f.prefDietHint}
          checked={values.showDiet}
          onCheckedChange={(v) => set("showDiet", v, true)}
        />

        <PrefBlock
          id={fid("showAccommodation")}
          label={f.prefAccommodation}
          hint={f.prefAccommodationHint}
          checked={values.showAccommodation}
          onCheckedChange={(v) => set("showAccommodation", v, true)}
          settings={
            <>
              <Field
                id={fid("accommodationId")}
                label={f.hotel}
                hint={hotels.length ? f.hotelHint : f.noHotels}
                error={err("accommodationId")}
              >
                {(a) => (
                  <Select
                    value={values.accommodationId || NO_HOTEL}
                    onValueChange={(v) =>
                      set("accommodationId", v === NO_HOTEL ? "" : v, true)
                    }
                    disabled={hotels.length === 0}
                  >
                    <SelectTrigger
                      {...a}
                      className={cn(
                        adminControl,
                        "w-full min-w-0 *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:truncate md:w-96",
                      )}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        value={NO_HOTEL}
                        className="min-h-11 md:min-h-8"
                      >
                        {f.hotelNone}
                      </SelectItem>
                      {hotels.map((h) => (
                        <SelectItem
                          key={h.id}
                          value={h.id}
                          className="min-h-11 md:min-h-8"
                        >
                          {h.address ? `${h.name}, ${h.address}` : h.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </Field>

              {values.showAccommodation && (
                <div className="grid gap-3">
                  <div className="flex items-start gap-3">
                    <Switch
                      id={fid("defaultHotel")}
                      checked={values.defaultNeedsAccommodation}
                      onCheckedChange={setDefaultHotel}
                      aria-describedby={fid("defaultHotel-hint")}
                      className="mt-0.5"
                    />
                    <div className="grid gap-0.5">
                      <Label htmlFor={fid("defaultHotel")}>
                        {f.defaultHotel}
                      </Label>
                      <p
                        id={fid("defaultHotel-hint")}
                        className="text-xs text-muted-foreground"
                      >
                        {answered ? f.defaultAnswered : f.defaultHotelHint}
                      </p>
                    </div>
                  </div>
                  {values.defaultNeedsAccommodation && (
                    <fieldset className="grid gap-2">
                      <legend className="mb-2 text-sm font-medium">
                        {f.defaultNights}
                      </legend>
                      {nights.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          {f.defaultNightsNoEvents}
                        </p>
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {nights.map((night) => {
                            const checked =
                              values.defaultAccommodationNights.includes(night);
                            return (
                              <label
                                key={night}
                                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 has-data-checked:border-primary has-data-checked:bg-accent"
                              >
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={(v) =>
                                    set(
                                      "defaultAccommodationNights",
                                      v
                                        ? [
                                            ...values.defaultAccommodationNights,
                                            night,
                                          ]
                                        : values.defaultAccommodationNights.filter(
                                            (x) => x !== night,
                                          ),
                                      true,
                                    )
                                  }
                                />
                                <span className="text-sm">
                                  {nightLabel(night)}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </fieldset>
                  )}
                </div>
              )}
            </>
          }
        />

        <PrefBlock
          id={fid("showNotes")}
          label={f.prefNotes}
          hint={f.prefNotesHint}
          checked={values.showNotes}
          onCheckedChange={(v) => set("showNotes", v, true)}
        />
      </Section>

      <Section
        title={f.guests}
        hint={f.guestsHint}
        flush
        action={
          <span className="text-sm text-muted-foreground tabular-nums">
            {values.guests.length}/{values.maxGuests || "–"}
          </span>
        }
      >
        {err("guests") && (
          <p className="bg-card px-4 py-3 text-sm text-destructive md:px-5">
            {err("guests")}
          </p>
        )}
        <ol className="grid gap-1">
          {values.guests.map((g, i) => {
            const p = `guests.${i}`;
            const gid = (name: string) => fid(`g${g.key}-${name}`);
            const name =
              [g.firstName, g.lastName].filter(Boolean).join(" ") ||
              f.guest(i + 1);
            return (
              <li key={g.key}>
                <fieldset className="grid gap-4 bg-card px-4 py-4 md:px-5">
                  <legend className="sr-only">{f.guest(i + 1)}</legend>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        aria-hidden
                        className="grid size-7 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                      >
                        {i + 1}
                      </span>
                      <span className="font-medium">{name}</span>
                      {g.isPlusOne && (
                        <Badge variant="secondary">{f.plusOne}</Badge>
                      )}
                      {g.emailOptIn && (
                        <Badge variant="outline">{f.optInEmail}</Badge>
                      )}
                      {g.smsOptIn && (
                        <Badge variant="outline">{f.optInSms}</Badge>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11 md:size-8"
                        aria-label={`${f.moveUp}: ${name}`}
                        disabled={i === 0}
                        onClick={() => moveGuest(i, -1)}
                      >
                        <ArrowUp aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11 md:size-8"
                        aria-label={`${f.moveDown}: ${name}`}
                        disabled={i === values.guests.length - 1}
                        onClick={() => moveGuest(i, 1)}
                      >
                        <ArrowDown aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11 text-destructive hover:text-destructive md:size-8"
                        aria-label={f.removeGuest(name)}
                        disabled={values.guests.length === 1}
                        onClick={() =>
                          set(
                            "guests",
                            values.guests.filter((_, j) => j !== i),
                            true,
                          )
                        }
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                  </div>
                  {err(p) && (
                    <p className="text-sm text-destructive">{err(p)}</p>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Field
                      id={gid("first")}
                      label={f.firstName}
                      error={err(`${p}.firstName`)}
                    >
                      {(a) => (
                        <Input
                          {...a}
                          className={adminControl}
                          value={g.firstName}
                          onChange={(e) =>
                            setGuest(i, { firstName: e.target.value })
                          }
                          maxLength={80}
                          autoComplete="off"
                          required
                        />
                      )}
                    </Field>
                    <Field
                      id={gid("last")}
                      label={f.lastName}
                      error={err(`${p}.lastName`)}
                    >
                      {(a) => (
                        <Input
                          {...a}
                          className={adminControl}
                          value={g.lastName}
                          onChange={(e) =>
                            setGuest(i, { lastName: e.target.value })
                          }
                          maxLength={80}
                          autoComplete="off"
                        />
                      )}
                    </Field>
                    <Field
                      id={gid("email")}
                      label={f.email}
                      error={err(`${p}.email`)}
                    >
                      {(a) => (
                        <Input
                          {...a}
                          className={adminControl}
                          type="email"
                          inputMode="email"
                          value={g.email}
                          onChange={(e) =>
                            setGuest(i, { email: e.target.value })
                          }
                          autoComplete="off"
                        />
                      )}
                    </Field>
                    <Field
                      id={gid("phone")}
                      label={f.phone}
                      error={err(`${p}.phone`)}
                    >
                      {(a) => (
                        <Input
                          {...a}
                          className={adminControl}
                          type="tel"
                          inputMode="tel"
                          value={g.phone}
                          onChange={(e) =>
                            setGuest(i, { phone: e.target.value })
                          }
                          autoComplete="off"
                        />
                      )}
                    </Field>
                  </div>
                  <div className="flex flex-wrap items-end gap-4">
                    <label className="flex min-h-11 cursor-pointer items-center gap-3">
                      <Checkbox
                        checked={g.isChild}
                        onCheckedChange={(v) =>
                          setGuest(i, { isChild: v === true }, true)
                        }
                      />
                      <span className="text-sm font-medium">{f.isChild}</span>
                    </label>
                    {g.isChild && (
                      <Field
                        id={gid("age")}
                        label={f.childAge}
                        error={err(`${p}.childAge`)}
                      >
                        {(a) => (
                          <Input
                            {...a}
                            className={cn(adminControl, "w-24")}
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={17}
                            value={g.childAge}
                            onChange={(e) =>
                              setGuest(i, { childAge: e.target.value })
                            }
                          />
                        )}
                      </Field>
                    )}
                  </div>
                </fieldset>
              </li>
            );
          })}
        </ol>
        <div className="bg-card px-4 py-4 md:px-5">
          <Button
            type="button"
            variant="outline"
            className={adminButton}
            disabled={values.guests.length >= 20}
            onClick={() =>
              set("guests", [...values.guests, withKey(emptyGuest())], true)
            }
          >
            <Plus aria-hidden />
            {f.addGuest}
          </Button>
        </div>
      </Section>

      {actionsSlot &&
        createPortal(
          <>
            <p role="status" className="text-sm text-destructive">
              {status === "invalid" && f.invalid}
              {status === "notFound" && f.notFound}
              {status === "failed" && pl.common.errorGeneric}
            </p>
            {toolbar}
            {!invitationId && (
              <Button
                type="submit"
                form={`${uid}form`}
                className={`${adminButton} min-w-40`}
                disabled={pending}
              >
                {pending ? f.saving : f.create}
              </Button>
            )}
          </>,
          actionsSlot,
        )}
    </form>
  );
}
