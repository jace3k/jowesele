"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveScheduleItem } from "@/app/admin/(panel)/plan/actions";
import { adminButton, adminControl } from "@/components/admin/controls";
import { Field } from "@/components/admin/invitations/invitation-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { pl } from "@/content/pl";
import { toWarsawLocalInput } from "@/lib/dates";
import type { AdminPlanItem } from "@/lib/schedule/admin";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import { scheduleItemSchema } from "@/lib/validation/schedule";

const f = pl.admin.plan.form;

export type CrewOption = { id: string; name: string; role: string };

/** Add or edit one step. Closes and refreshes the page after a save. */
export function ScheduleItemDialog({
  eventId,
  defaultStart,
  item,
  crew,
  onClose,
}: {
  eventId: string;
  defaultStart: Date;
  item: AdminPlanItem | null;
  crew: CrewOption[];
  onClose: () => void;
}) {
  const router = useRouter();
  const uid = useId();
  const [values, setValues] = useState({
    startsAt: toWarsawLocalInput(item?.startsAt ?? defaultStart),
    title: item?.title ?? "",
    location: item?.location ?? "",
    description: item?.description ?? "",
    privateNote: item?.privateNote ?? "",
    visibleToGuests: item?.visibleToGuests ?? true,
    crewIds: item?.crew.map((c) => c.id) ?? [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof typeof values>(
    key: K,
    value: (typeof values)[K],
  ) => setValues((v) => ({ ...v, [key]: value }));
  const fid = (name: string) => `${uid}${name}`;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { eventId, ...values };
    const local = scheduleItemSchema.safeParse(payload);
    if (!local.success) {
      setErrors(fieldErrors(local.error));
      setMessage(f.invalid);
      return;
    }
    startTransition(async () => {
      try {
        const res = await saveScheduleItem(item?.id ?? null, payload);
        if (!res.ok) {
          setErrors(res.error === "invalid" ? res.fields : {});
          setMessage(res.error === "invalid" ? f.invalid : f.notFound);
          return;
        }
      } catch {
        setMessage(pl.common.errorGeneric);
        return;
      }
      toast.success(pl.admin.autosave.saved);
      router.refresh();
      onClose();
    });
  };

  const text = (
    key: "title" | "location",
    label: string,
    hint: string,
    max: number,
  ) => (
    <Field id={fid(key)} label={label} hint={hint} error={errors[key]}>
      {(a) => (
        <Input
          {...a}
          className={adminControl}
          value={values[key]}
          onChange={(e) => set(key, e.target.value)}
          maxLength={max}
        />
      )}
    </Field>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? f.editTitle : f.addTitle}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={submit}
          noValidate
          className="grid gap-4"
          aria-busy={pending}
        >
          <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
            <Field
              id={fid("startsAt")}
              label={f.startsAt}
              hint={f.startsAtHint}
              error={errors.startsAt}
            >
              {(a) => (
                <Input
                  {...a}
                  type="datetime-local"
                  className={adminControl}
                  value={values.startsAt}
                  onChange={(e) => set("startsAt", e.target.value)}
                />
              )}
            </Field>
            {text("title", f.title, f.titleHint, 120)}
          </div>
          {text("location", f.location, f.locationHint, 120)}
          <Field
            id={fid("description")}
            label={f.description}
            error={errors.description}
          >
            {(a) => (
              <Textarea
                {...a}
                className="min-h-16 text-base md:text-sm"
                value={values.description}
                onChange={(e) => set("description", e.target.value)}
                maxLength={2000}
              />
            )}
          </Field>
          <Field
            id={fid("privateNote")}
            label={f.privateNote}
            hint={f.privateNoteHint}
            error={errors.privateNote}
          >
            {(a) => (
              <Textarea
                {...a}
                className="min-h-16 text-base md:text-sm"
                value={values.privateNote}
                onChange={(e) => set("privateNote", e.target.value)}
                maxLength={2000}
              />
            )}
          </Field>

          <div className="flex items-start gap-3">
            <Switch
              id={fid("visible")}
              checked={values.visibleToGuests}
              onCheckedChange={(v) => set("visibleToGuests", v)}
              aria-describedby={fid("visible-hint")}
              className="mt-0.5"
            />
            <div className="grid gap-0.5">
              <Label htmlFor={fid("visible")}>{f.visible}</Label>
              <p
                id={fid("visible-hint")}
                className="text-xs text-muted-foreground"
              >
                {f.visibleHint}
              </p>
            </div>
          </div>

          <fieldset className="grid gap-1.5">
            <legend className="text-sm font-medium">{f.crew}</legend>
            <p className="text-xs text-muted-foreground">
              {crew.length ? f.crewHint : f.noCrew}
            </p>
            {crew.length > 0 && (
              <ul className="grid gap-x-4 sm:grid-cols-2">
                {crew.map((c) => {
                  const checked = values.crewIds.includes(c.id);
                  return (
                    <li key={c.id}>
                      <Label className="flex min-h-11 items-center gap-2.5 font-normal md:min-h-9">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) =>
                            set(
                              "crewIds",
                              v
                                ? [...values.crewIds, c.id]
                                : values.crewIds.filter((x) => x !== c.id),
                            )
                          }
                        />
                        <span>
                          {c.name}
                          <span className="text-muted-foreground">
                            {" "}
                            · {c.role}
                          </span>
                        </span>
                      </Label>
                    </li>
                  );
                })}
              </ul>
            )}
          </fieldset>

          <DialogFooter className="items-center gap-2">
            <p role="status" className="mr-auto text-sm text-destructive">
              {message}
            </p>
            <Button
              type="button"
              variant="outline"
              className={adminButton}
              onClick={onClose}
              disabled={pending}
            >
              {pl.common.cancel}
            </Button>
            <Button type="submit" className={adminButton} disabled={pending}>
              {pending ? f.saving : f.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
