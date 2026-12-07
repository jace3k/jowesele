"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveAccommodation } from "@/app/admin/(panel)/noclegi/actions";
import { adminButton, adminControl } from "@/components/admin/controls";
import { Field } from "@/components/admin/invitations/invitation-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { pl } from "@/content/pl";
import type { AdminPlace } from "@/lib/admin/accommodation";
import {
  type AccommodationInput,
  accommodationSchema,
} from "@/lib/validation/accommodation";
import { fieldErrors } from "@/lib/validation/invitation-admin";

const f = pl.admin.accommodation.form;

type TextKey = Exclude<keyof AccommodationInput, "notes">;

/** Add or edit one place to stay. */
export function PlaceDialog({
  place,
  onClose,
}: {
  place: AdminPlace | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const uid = useId();
  const [values, setValues] = useState<AccommodationInput>({
    name: place?.name ?? "",
    address: place?.address ?? "",
    distanceKm:
      place?.distanceKm != null
        ? String(place.distanceKm).replace(".", ",")
        : "",
    url: place?.url ?? "",
    phone: place?.phone ?? "",
    discountCode: place?.discountCode ?? "",
    notes: place?.notes ?? "",
    capacity: place?.capacity != null ? String(place.capacity) : "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fid = (name: string) => `${uid}${name}`;

  const set = (key: keyof AccommodationInput, value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const local = accommodationSchema.safeParse(values);
    if (!local.success) {
      setErrors(fieldErrors(local.error));
      setMessage(f.invalid);
      return;
    }
    startTransition(async () => {
      try {
        const res = await saveAccommodation(place?.id ?? null, values);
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
    key: TextKey,
    label: string,
    opts: {
      hint?: string;
      max: number;
      type?: string;
      inputMode?: "tel" | "url" | "decimal" | "numeric";
      className?: string;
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
          type={opts.type ?? "text"}
          inputMode={opts.inputMode}
          className={adminControl}
          value={values[key]}
          onChange={(e) => set(key, e.target.value)}
          maxLength={opts.max}
        />
      )}
    </Field>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{place ? f.editTitle : f.addTitle}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={submit}
          noValidate
          className="grid gap-4"
          aria-busy={pending}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {text("name", f.name, {
              hint: f.nameHint,
              max: 120,
              className: "sm:col-span-2",
            })}
            {text("address", f.address, {
              max: 200,
              className: "sm:col-span-2",
            })}
            {text("distanceKm", f.distanceKm, { max: 8, inputMode: "decimal" })}
            {text("capacity", f.capacity, {
              hint: f.capacityHint,
              max: 3,
              inputMode: "numeric",
            })}
            {text("phone", f.phone, { max: 30, type: "tel", inputMode: "tel" })}
            {text("discountCode", f.discountCode, {
              hint: f.discountCodeHint,
              max: 60,
            })}
            {text("url", f.url, {
              max: 500,
              type: "url",
              inputMode: "url",
              className: "sm:col-span-2",
            })}
          </div>
          <Field
            id={fid("notes")}
            label={f.notes}
            hint={f.notesHint}
            error={errors.notes}
          >
            {(a) => (
              <Textarea
                {...a}
                className="min-h-20 text-base md:text-sm"
                value={values.notes}
                onChange={(e) => set("notes", e.target.value)}
                maxLength={2000}
              />
            )}
          </Field>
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
