"use client";

import { ArrowDown, ArrowUp, Check, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useId,
  useState,
  useSyncExternalStore,
  useTransition,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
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
import {
  adminInvitationSchema,
  fieldErrors,
} from "@/lib/validation/invitation-admin";
import {
  emptyGuest,
  type InvitationFormGuest,
  type InvitationFormValues,
} from "./form-values";

const t = pl.admin.invitations;
const f = t.form;
/** Radix Select can't hold "": the "no hotel" option's value. */
const NO_HOTEL = "none";

type Row = InvitationFormGuest & { key: string };

let keySeq = 0;
const withKey = (g: InvitationFormGuest): Row => ({
  ...g,
  key: g.id ?? `new-${++keySeq}`,
});

const control = "h-11 text-base md:h-9 md:text-sm";

function Field({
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
    <div className={cn("grid content-start gap-1.5", className)}>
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

function Section({
  title,
  hint,
  children,
  action,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-card shadow-xs">
      <header className="flex flex-wrap items-end justify-between gap-2 border-b px-4 py-3 md:px-5">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        </div>
        {action}
      </header>
      <div className="grid gap-5 p-4 md:p-5">{children}</div>
    </section>
  );
}

/** Create / edit form for one invitation and its guests. */
export function InvitationForm({
  invitationId,
  initial,
  events,
  hotels,
  toolbar,
}: {
  invitationId?: string;
  /** Extra actions shown in the page footer, left of the save button. */
  toolbar?: ReactNode;
  initial: InvitationFormValues;
  events: { id: string; name: string; when: string }[];
  /** The couple's accommodation list, for the hotel shown on the invitation. */
  hotels: { id: string; name: string; address: string | null }[];
}) {
  const router = useRouter();
  const uid = useId();
  // The footer lives in AdminPage's full-width slot, outside this form's column.
  const footerSlot = useSyncExternalStore(
    () => () => {},
    () => document.getElementById("admin-page-footer"),
    () => null,
  );
  const [values, setValues] = useState(() => ({
    ...initial,
    guests: initial.guests.map(withKey),
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<
    "idle" | "saved" | "invalid" | "notFound" | "failed"
  >("idle");
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof typeof values>(
    key: K,
    value: (typeof values)[K],
  ) => {
    setValues((v) => ({ ...v, [key]: value }));
    setStatus("idle");
  };
  const setGuest = (i: number, patch: Partial<Row>) =>
    set(
      "guests",
      values.guests.map((g, j) => (j === i ? { ...g, ...patch } : g)),
    );
  const moveGuest = (i: number, by: -1 | 1) => {
    const next = [...values.guests];
    const [g] = next.splice(i, 1);
    if (g) next.splice(i + by, 0, g);
    set("guests", next);
  };

  const err = (path: string) => errors[path];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      displayName: values.displayName,
      salutation: values.salutation,
      maxGuests: values.maxGuests,
      allowPlusOne: values.allowPlusOne,
      notesAdmin: values.notesAdmin,
      eventIds: values.eventIds,
      accommodationId: values.accommodationId,
      guests: values.guests.map((g) => ({
        ...(g.id && { id: g.id }),
        firstName: g.firstName,
        lastName: g.lastName,
        isChild: g.isChild,
        childAge: g.childAge,
        email: g.email,
        phone: g.phone,
      })),
    };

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
        res = invitationId
          ? await updateInvitation(invitationId, payload)
          : await createInvitation(payload);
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
      if (!invitationId) {
        router.push(`/admin/zaproszenia/${res.id}`);
        return;
      }
      // Keep editing: new rows now exist in the DB, so adopt their ids.
      setValues((v) => ({
        ...v,
        guests: v.guests.map((g, i) => ({ ...g, id: res.guestIds[i] ?? g.id })),
      }));
      setStatus("saved");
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
                className={control}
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
                className={control}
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
                className={cn(control, "w-28")}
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
              onCheckedChange={(v) => set("allowPlusOne", v)}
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
        </div>

        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">{f.events}</legend>
          <p className="text-xs text-muted-foreground">{f.eventsHint}</p>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground">{f.noEvents}</p>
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
                set("accommodationId", v === NO_HOTEL ? "" : v)
              }
              disabled={hotels.length === 0}
            >
              <SelectTrigger {...a} className={cn(control, "w-full md:w-96")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_HOTEL} className="min-h-11 md:min-h-8">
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

      <Section
        title={f.guests}
        hint={f.guestsHint}
        action={
          <span className="text-sm text-muted-foreground tabular-nums">
            {values.guests.length}/{values.maxGuests || "–"}
          </span>
        }
      >
        {err("guests") && (
          <p className="text-sm text-destructive">{err("guests")}</p>
        )}
        <ol className="grid gap-4">
          {values.guests.map((g, i) => {
            const p = `guests.${i}`;
            const gid = (name: string) => fid(`g${g.key}-${name}`);
            const name =
              [g.firstName, g.lastName].filter(Boolean).join(" ") ||
              f.guest(i + 1);
            return (
              <li key={g.key}>
                <fieldset className="grid gap-4 rounded-lg border bg-background/60 p-3 md:p-4">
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
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      id={gid("first")}
                      label={f.firstName}
                      error={err(`${p}.firstName`)}
                    >
                      {(a) => (
                        <Input
                          {...a}
                          className={control}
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
                          className={control}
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
                          className={control}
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
                          className={control}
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
                          setGuest(i, { isChild: v === true })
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
                            className={cn(control, "w-24")}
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
        <div>
          <Button
            type="button"
            variant="outline"
            className="h-11 md:h-9"
            disabled={values.guests.length >= 20}
            onClick={() =>
              set("guests", [...values.guests, withKey(emptyGuest())])
            }
          >
            <Plus aria-hidden />
            {f.addGuest}
          </Button>
        </div>
      </Section>

      {footerSlot &&
        createPortal(
          <div className="flex flex-wrap items-center gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur md:px-8">
            {toolbar}
            <p
              role="status"
              className={cn(
                "text-sm",
                status === "saved" ? "text-emerald-800" : "text-destructive",
              )}
            >
              {status === "saved" && (
                <span className="inline-flex items-center gap-1">
                  <Check aria-hidden className="size-4" />
                  {f.saved}
                </span>
              )}
              {status === "invalid" && f.invalid}
              {status === "notFound" && f.notFound}
              {status === "failed" && pl.common.errorGeneric}
            </p>
            <Button
              type="submit"
              form={`${uid}form`}
              className="ml-auto h-11 min-w-40 md:h-9"
              disabled={pending}
            >
              {pending ? f.saving : invitationId ? f.save : f.create}
            </Button>
          </div>,
          footerSlot,
        )}
    </form>
  );
}
