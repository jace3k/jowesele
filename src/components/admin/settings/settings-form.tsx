"use client";

import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  regenerateTableQrToken,
  saveSettings,
} from "@/app/admin/(panel)/ustawienia/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { pl } from "@/content/pl";
import {
  MAX_CONTACTS,
  settingsSchema,
  type SettingsInput,
} from "@/lib/validation/settings";
import { fieldErrors } from "@/lib/validation/invitation-admin";

const t = pl.admin.settings;
const control = "h-11 text-base md:h-9 md:text-sm";

type Toggle =
  | "photoUploadEnabled"
  | "guestbookEnabled"
  | "galleryPublicToGuests"
  | "seatingVisible";

const toggles: { key: Toggle; label: string }[] = [
  { key: "photoUploadEnabled", label: t.photoUpload },
  { key: "guestbookEnabled", label: t.guestbook },
  { key: "galleryPublicToGuests", label: t.galleryPublic },
  { key: "seatingVisible", label: t.seating },
];

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-4 rounded-xl border bg-card p-4 md:p-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Err({ id, msg }: { id: string; msg?: string }) {
  return msg ? (
    <p id={id} role="alert" className="text-sm text-destructive">
      {msg}
    </p>
  ) : null;
}

export function SettingsForm({ initial }: { initial: SettingsInput }) {
  const [v, setV] = useState<SettingsInput>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "saved" | "invalid">("idle");
  const [pending, start] = useTransition();

  const set = <K extends keyof SettingsInput>(k: K, val: SettingsInput[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    setStatus("idle");
  };
  const setContact = (
    i: number,
    patch: Partial<SettingsInput["contacts"][0]>,
  ) =>
    set(
      "contacts",
      v.contacts.map((c, j) => (j === i ? { ...c, ...patch } : c)),
    );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = settingsSchema.safeParse(v);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setStatus("invalid");
      return;
    }
    start(async () => {
      const res = await saveSettings(v);
      if (res.ok) {
        setErrors({});
        setStatus("saved");
      } else {
        setErrors(res.fields);
        setStatus("invalid");
      }
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-6" noValidate>
      <Section title={t.couple}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-1.5 md:col-span-2">
            <Label htmlFor="coupleNames">{t.coupleNames}</Label>
            <Input
              id="coupleNames"
              className={control}
              value={v.coupleNames}
              aria-invalid={!!errors.coupleNames}
              onChange={(e) => set("coupleNames", e.target.value)}
            />
            <Err id="coupleNames-error" msg={errors.coupleNames} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="weddingDate">{t.weddingDate}</Label>
            <Input
              id="weddingDate"
              type="date"
              className={control}
              value={v.weddingDate}
              aria-invalid={!!errors.weddingDate}
              onChange={(e) => set("weddingDate", e.target.value)}
            />
            <Err id="weddingDate-error" msg={errors.weddingDate} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="rsvpDeadline">{t.rsvpDeadline}</Label>
            <Input
              id="rsvpDeadline"
              type="datetime-local"
              className={control}
              value={v.rsvpDeadline}
              aria-invalid={!!errors.rsvpDeadline}
              aria-describedby="rsvpDeadline-hint"
              onChange={(e) => set("rsvpDeadline", e.target.value)}
            />
            <p id="rsvpDeadline-hint" className="text-sm text-muted-foreground">
              {t.rsvpDeadlineHint}
            </p>
            <Err id="rsvpDeadline-error" msg={errors.rsvpDeadline} />
          </div>
        </div>
      </Section>

      <Section title={t.contacts} hint={t.contactsHint}>
        <div className="grid gap-3">
          {v.contacts.map((c, i) => (
            <div key={i} className="grid gap-1.5">
              <div className="flex flex-wrap items-end gap-2">
                <div className="grid min-w-32 flex-1 gap-1.5">
                  <Label htmlFor={`contact-name-${i}`}>{t.contactName}</Label>
                  <Input
                    id={`contact-name-${i}`}
                    className={control}
                    value={c.name}
                    onChange={(e) => setContact(i, { name: e.target.value })}
                  />
                </div>
                <div className="grid min-w-44 flex-[2] gap-1.5">
                  <Label htmlFor={`contact-phone-${i}`}>{t.contactPhone}</Label>
                  <Input
                    id={`contact-phone-${i}`}
                    type="tel"
                    inputMode="tel"
                    autoComplete="off"
                    className={control}
                    value={c.phone}
                    aria-invalid={!!errors[`contacts.${i}.phone`]}
                    onChange={(e) => setContact(i, { phone: e.target.value })}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-11 md:size-9"
                  aria-label={t.removeContact(i + 1)}
                  onClick={() =>
                    set(
                      "contacts",
                      v.contacts.filter((_, j) => j !== i),
                    )
                  }
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
              <Err
                id={`contact-error-${i}`}
                msg={errors[`contacts.${i}.phone`]}
              />
            </div>
          ))}
          {v.contacts.length < MAX_CONTACTS && (
            <Button
              type="button"
              variant="outline"
              className="h-11 w-fit md:h-9"
              onClick={() =>
                set("contacts", [...v.contacts, { name: "", phone: "" }])
              }
            >
              <Plus aria-hidden />
              {t.addContact}
            </Button>
          )}
        </div>
      </Section>

      <Section title={t.features}>
        <ul className="grid gap-1">
          {toggles.map(({ key, label }) => (
            <li
              key={key}
              className="flex min-h-11 items-center justify-between gap-4"
            >
              <Label htmlFor={key} className="flex-1 text-base md:text-sm">
                {label}
              </Label>
              <Switch
                id={key}
                checked={v[key]}
                onCheckedChange={(on) => set(key, on)}
              />
            </li>
          ))}
        </ul>
      </Section>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" className="h-11 md:h-9" disabled={pending}>
          {pending ? t.saving : t.save}
        </Button>
        <p role="status" className="text-sm">
          {status === "saved" && (
            <span className="text-muted-foreground">{t.saved}</span>
          )}
          {status === "invalid" && (
            <span className="text-destructive">{t.saveFailed}</span>
          )}
        </p>
      </div>
    </form>
  );
}

export function TableQrSection() {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Section title={t.tableQr} hint={t.tableQrHint}>
      <Button
        type="button"
        variant="outline"
        className="h-11 w-fit md:h-9"
        onClick={() => setOpen(true)}
      >
        <RefreshCw aria-hidden />
        {t.regenerate}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.regenerateTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.regenerateBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.cancel}</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              onClick={(e) => {
                e.preventDefault();
                start(async () => {
                  await regenerateTableQrToken();
                  setOpen(false);
                  router.refresh();
                });
              }}
            >
              {t.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Section>
  );
}
