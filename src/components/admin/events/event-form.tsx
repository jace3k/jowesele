"use client";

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
import {
  createEvent,
  updateEvent,
  type SaveEventResult,
} from "@/app/admin/(panel)/wydarzenia/actions";
import { adminButton, adminControl } from "@/components/admin/controls";
import { Field, Section } from "@/components/admin/invitations/invitation-form";
import { useAutoSave } from "@/components/admin/use-autosave";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { pl } from "@/content/pl";
import { adminEventSchema } from "@/lib/validation/event-admin";
import { fieldErrors } from "@/lib/validation/invitation-admin";

const f = pl.admin.events.form;

/** Raw form values (strings, as the inputs hold them). */
export type EventFormValues = {
  name: string;
  /** `datetime-local` value in Europe/Warsaw. */
  startsAt: string;
  endsAt: string;
  venueName: string;
  address: string;
  mapUrl: string;
  lat: string;
  lng: string;
  description: string;
};

const signature = (v: EventFormValues) => JSON.stringify(v);

/** Create / edit form for one event. */
export function EventForm({
  eventId,
  initial,
  invitationCount = 0,
  toolbar,
}: {
  eventId?: string;
  initial: EventFormValues;
  /** New events: how many invitations "invite all" would add. */
  invitationCount?: number;
  /** Extra actions shown in the page header, left of the save button. */
  toolbar?: ReactNode;
}) {
  const router = useRouter();
  const uid = useId();
  const actionsSlot = useSyncExternalStore(
    () => () => {},
    () => document.getElementById("admin-page-actions"),
    () => null,
  );
  const [values, setValues] = useState(initial);
  const valuesRef = useRef(values);
  const [inviteAll, setInviteAll] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<
    "idle" | "invalid" | "notFound" | "failed"
  >("idle");
  const [pending, startTransition] = useTransition();

  // Existing events save on blur; no save button.
  const autosave = useAutoSave(values, signature, async (current) => {
    if (!eventId) return false;
    const local = adminEventSchema.safeParse(current);
    if (!local.success) {
      setErrors(fieldErrors(local.error));
      setStatus("invalid");
      toast.error(pl.admin.autosave.invalid);
      return false;
    }
    const res = await updateEvent(eventId, current);
    if (!res.ok) {
      setErrors(res.error === "invalid" ? res.fields : {});
      setStatus(res.error);
      toast.error(
        res.error === "invalid" ? pl.admin.autosave.invalid : f.notFound,
      );
      return false;
    }
    setErrors({});
    setStatus("idle");
    router.refresh();
    return true;
  });

  const set = (key: keyof EventFormValues, value: string) => {
    const next = { ...valuesRef.current, [key]: value };
    valuesRef.current = next;
    setValues(next);
    setStatus("idle");
  };

  const focusFirstError = () =>
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>(
          `#${CSS.escape(`${uid}form`)} [aria-invalid]`,
        )
        ?.focus(),
    );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (eventId) return; // autosaved
    const local = adminEventSchema.safeParse(values);
    if (!local.success) {
      setErrors(fieldErrors(local.error));
      setStatus("invalid");
      focusFirstError();
      return;
    }
    startTransition(async () => {
      let res: SaveEventResult;
      try {
        res = await createEvent({ event: values, inviteAll });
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
      router.push(`/admin/wydarzenia/${res.id}`);
    });
  };

  const fid = (name: string) => `${uid}${name}`;
  const text = (
    key: keyof EventFormValues,
    label: string,
    opts: {
      hint?: string;
      max: number;
      type?: string;
      inputMode?: "decimal" | "url";
      className?: string;
      required?: boolean;
    },
  ) => (
    <Field
      id={fid(key)}
      label={label}
      hint={opts.hint}
      error={errors[key]}
      className={opts.className}
    >
      {(a) => (
        <Input
          {...a}
          className={adminControl}
          type={opts.type ?? "text"}
          inputMode={opts.inputMode}
          value={values[key]}
          onChange={(e) => set(key, e.target.value)}
          maxLength={opts.max}
          autoComplete="off"
          required={opts.required}
        />
      )}
    </Field>
  );

  return (
    <form
      id={`${uid}form`}
      onSubmit={submit}
      onBlur={() => eventId && void autosave(valuesRef.current)}
      noValidate
      className="flex flex-col gap-6"
      aria-busy={pending}
    >
      <Section title={f.details} hint={f.detailsHint}>
        {text("name", f.name, { hint: f.nameHint, max: 120, required: true })}
        <div className="grid gap-5 md:grid-cols-2">
          {text("startsAt", f.startsAt, {
            hint: f.timeHint,
            max: 16,
            type: "datetime-local",
            required: true,
          })}
          {text("endsAt", f.endsAt, {
            hint: f.timeHint,
            max: 16,
            type: "datetime-local",
          })}
        </div>
        <Field
          id={fid("description")}
          label={f.description}
          hint={f.descriptionHint}
          error={errors.description}
        >
          {(a) => (
            <Textarea
              {...a}
              className="min-h-24 text-base md:text-sm"
              value={values.description}
              onChange={(e) => set("description", e.target.value)}
              maxLength={4000}
            />
          )}
        </Field>
      </Section>

      <Section title={f.place} hint={f.placeHint}>
        <div className="grid gap-5 md:grid-cols-2">
          {text("venueName", f.venueName, { max: 160, required: true })}
          {text("address", f.address, { max: 240, required: true })}
        </div>
        {text("mapUrl", f.mapUrl, {
          hint: f.mapUrlHint,
          max: 2000,
          type: "url",
          inputMode: "url",
        })}
        <div className="grid gap-5 sm:grid-cols-2">
          {text("lat", f.lat, {
            hint: f.coordsHint,
            max: 20,
            inputMode: "decimal",
          })}
          {text("lng", f.lng, { max: 20, inputMode: "decimal" })}
        </div>
      </Section>

      {!eventId && (
        <section className="flex items-start gap-3 rounded-xl border bg-card p-4 shadow-xs md:p-5">
          <Switch
            id={fid("inviteAll")}
            checked={inviteAll}
            onCheckedChange={setInviteAll}
            disabled={invitationCount === 0}
            aria-describedby={fid("inviteAll-hint")}
            className="mt-0.5"
          />
          <div className="grid gap-0.5">
            <Label
              htmlFor={fid("inviteAll")}
              className="text-base font-semibold"
            >
              {f.inviteAll}
            </Label>
            <p
              id={fid("inviteAll-hint")}
              className="text-xs text-muted-foreground"
            >
              {f.inviteAllHint(invitationCount)}
            </p>
          </div>
        </section>
      )}

      {actionsSlot &&
        createPortal(
          <>
            <p role="status" className="text-sm text-destructive">
              {status === "invalid" && f.invalid}
              {status === "notFound" && f.notFound}
              {status === "failed" && pl.common.errorGeneric}
            </p>
            {toolbar}
            {!eventId && (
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
