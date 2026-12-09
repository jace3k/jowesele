"use client";

import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  adminButton,
  adminControl,
  adminIconButton,
} from "@/components/admin/controls";
import { useAutoSave } from "@/components/admin/use-autosave";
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

type Toggle =
  | "notificationsEnabled"
  | "photoUploadEnabled"
  | "guestbookEnabled"
  | "guestbookModeration"
  | "guestbookPublic"
  | "guestbookTableWriting"
  | "galleryPublicToGuests"
  | "seatingVisible"
  | "musicEnabled"
  | "musicModeration"
  | "musicPublic";

/** `under`: a sub-option shown indented and disabled while its parent is off. */
const toggles: { key: Toggle; label: string; under?: Toggle }[] = [
  { key: "notificationsEnabled", label: t.notifications },
  { key: "photoUploadEnabled", label: t.photoUpload },
  { key: "galleryPublicToGuests", label: t.galleryPublic },
  { key: "guestbookEnabled", label: t.guestbook },
  {
    key: "guestbookModeration",
    label: t.guestbookModeration,
    under: "guestbookEnabled",
  },
  {
    key: "guestbookPublic",
    label: t.guestbookPublic,
    under: "guestbookEnabled",
  },
  {
    key: "guestbookTableWriting",
    label: t.guestbookTableWriting,
    under: "guestbookEnabled",
  },
  { key: "musicEnabled", label: t.music },
  { key: "musicModeration", label: t.musicModeration, under: "musicEnabled" },
  { key: "musicPublic", label: t.musicPublic, under: "musicEnabled" },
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

const signature = (v: SettingsInput) => JSON.stringify(v);

export function SettingsForm({ initial }: { initial: SettingsInput }) {
  const [v, setV] = useState<SettingsInput>(initial);
  const latest = useRef(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const autosave = useAutoSave(initial, signature, async (value) => {
    const parsed = settingsSchema.safeParse(value);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      toast.error(pl.admin.autosave.invalid);
      return false;
    }
    const res = await saveSettings(value);
    if (!res.ok) {
      setErrors(res.fields);
      toast.error(pl.admin.autosave.invalid);
      return false;
    }
    setErrors({});
    return true;
  });

  /** Text edits only update state; the save happens on blur. */
  const apply = (next: SettingsInput, commit: boolean) => {
    latest.current = next;
    setV(next);
    if (commit) void autosave(next);
  };
  const set = <K extends keyof SettingsInput>(
    k: K,
    val: SettingsInput[K],
    commit = false,
  ) => apply({ ...latest.current, [k]: val }, commit);
  const setContact = (
    i: number,
    patch: Partial<SettingsInput["contacts"][0]>,
  ) =>
    set(
      "contacts",
      latest.current.contacts.map((c, j) => (j === i ? { ...c, ...patch } : c)),
    );

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      onBlur={() => void autosave(latest.current)}
      className="grid gap-6"
      noValidate
    >
      <Section title={t.couple}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid content-start gap-1.5 md:col-span-2">
            <Label htmlFor="coupleNames">{t.coupleNames}</Label>
            <Input
              id="coupleNames"
              className={adminControl}
              value={v.coupleNames}
              aria-invalid={!!errors.coupleNames}
              onChange={(e) => set("coupleNames", e.target.value)}
            />
            <Err id="coupleNames-error" msg={errors.coupleNames} />
          </div>
          <div className="grid content-start gap-1.5">
            <Label htmlFor="weddingDate">{t.weddingDate}</Label>
            <Input
              id="weddingDate"
              type="date"
              className={adminControl}
              value={v.weddingDate}
              aria-invalid={!!errors.weddingDate}
              onChange={(e) => set("weddingDate", e.target.value)}
            />
            <Err id="weddingDate-error" msg={errors.weddingDate} />
          </div>
          <div className="grid content-start gap-1.5">
            <Label htmlFor="rsvpDeadline">{t.rsvpDeadline}</Label>
            <Input
              id="rsvpDeadline"
              type="datetime-local"
              className={adminControl}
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
          <div className="grid content-start gap-1.5 md:col-span-2">
            <Label htmlFor="rsvpReminderDays">{t.rsvpReminderDays}</Label>
            <Input
              id="rsvpReminderDays"
              inputMode="numeric"
              placeholder="7, 2"
              className={`${adminControl} md:max-w-48`}
              value={v.rsvpReminderDays}
              aria-invalid={!!errors.rsvpReminderDays}
              aria-describedby="rsvpReminderDays-hint"
              onChange={(e) => set("rsvpReminderDays", e.target.value)}
            />
            <p
              id="rsvpReminderDays-hint"
              className="text-sm text-muted-foreground"
            >
              {t.rsvpReminderDaysHint}
            </p>
            <Err id="rsvpReminderDays-error" msg={errors.rsvpReminderDays} />
          </div>
        </div>
      </Section>

      <Section title={t.contacts} hint={t.contactsHint}>
        <div className="grid gap-3">
          {v.contacts.map((c, i) => (
            <div key={i} className="grid content-start gap-1.5">
              <div className="flex flex-wrap items-end gap-2">
                <div className="grid min-w-32 flex-1 gap-1.5">
                  <Label htmlFor={`contact-name-${i}`}>{t.contactName}</Label>
                  <Input
                    id={`contact-name-${i}`}
                    className={adminControl}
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
                    className={adminControl}
                    value={c.phone}
                    aria-invalid={!!errors[`contacts.${i}.phone`]}
                    onChange={(e) => setContact(i, { phone: e.target.value })}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className={adminIconButton}
                  aria-label={t.removeContact(i + 1)}
                  onClick={() =>
                    set(
                      "contacts",
                      latest.current.contacts.filter((_, j) => j !== i),
                      true,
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
              className={`${adminButton} w-fit`}
              onClick={() =>
                set(
                  "contacts",
                  [...latest.current.contacts, { name: "", phone: "" }],
                  true,
                )
              }
            >
              <Plus aria-hidden />
              {t.addContact}
            </Button>
          )}
        </div>
      </Section>

      <Section title={t.siteReadyTitle} hint={t.siteReadyHint}>
        <div className="flex min-h-11 items-center justify-between gap-4">
          <Label htmlFor="siteReady" className="flex-1 text-base md:text-sm">
            {t.siteReady}
          </Label>
          <Switch
            id="siteReady"
            checked={v.siteReady}
            onCheckedChange={(on) => set("siteReady", on, true)}
          />
        </div>
      </Section>

      <Section title={t.features}>
        <ul className="grid gap-1">
          {toggles.map(({ key, label, under }) => (
            <li
              key={key}
              className={
                under
                  ? "ml-4 flex min-h-11 items-center justify-between gap-4 border-l pl-4"
                  : "flex min-h-11 items-center justify-between gap-4"
              }
            >
              <Label
                htmlFor={key}
                className={
                  under && !v[under]
                    ? "flex-1 text-base text-muted-foreground md:text-sm"
                    : "flex-1 text-base md:text-sm"
                }
              >
                {label}
              </Label>
              <Switch
                id={key}
                checked={v[key]}
                disabled={under ? !v[under] : false}
                onCheckedChange={(on) => set(key, on, true)}
              />
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t.musicSection} hint={t.musicSectionHint}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid content-start gap-1.5">
            <Label htmlFor="musicRequestLimit">{t.musicLimit}</Label>
            <Input
              id="musicRequestLimit"
              inputMode="numeric"
              className={adminControl}
              value={v.musicRequestLimit}
              aria-invalid={!!errors.musicRequestLimit}
              onChange={(e) => set("musicRequestLimit", e.target.value)}
            />
            <Err id="musicRequestLimit-error" msg={errors.musicRequestLimit} />
          </div>
          <div className="grid content-start gap-1.5">
            <Label htmlFor="musicRequestDeadline">{t.musicDeadline}</Label>
            <Input
              id="musicRequestDeadline"
              type="datetime-local"
              className={adminControl}
              value={v.musicRequestDeadline}
              aria-invalid={!!errors.musicRequestDeadline}
              aria-describedby="musicRequestDeadline-hint"
              onChange={(e) => set("musicRequestDeadline", e.target.value)}
            />
            <p
              id="musicRequestDeadline-hint"
              className="text-sm text-muted-foreground"
            >
              {t.musicDeadlineHint}
            </p>
            <Err
              id="musicRequestDeadline-error"
              msg={errors.musicRequestDeadline}
            />
          </div>
        </div>
      </Section>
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
        className={`${adminButton} w-fit`}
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
                  toast.success(pl.admin.autosave.saved);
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
