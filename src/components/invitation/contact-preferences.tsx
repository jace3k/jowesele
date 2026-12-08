"use client";

import { BellRing } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { saveContacts } from "@/app/(guest)/actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { pl } from "@/content/pl";
import { guestContactSchema } from "@/lib/validation/rsvp";
import { invitationSerif, invitationWestern } from "./fonts";

export type ContactGuest = {
  id: string;
  name: string;
  email: string;
  /** Display format, e.g. "+48 600 100 200"; "" = none. */
  phone: string;
  emailOptIn: boolean;
  smsOptIn: boolean;
};

const dialogClass = `${invitationSerif.variable} ${invitationWestern.variable} inv-dialog inv-sheet`;
const field =
  "mt-1 h-12 w-full rounded-lg border border-dwor-ink/25 bg-white/80 px-3.5 text-base text-dwor-ink focus-visible:border-dwor-moss focus-visible:ring-2 focus-visible:ring-dwor-moss/30 focus-visible:outline-none aria-invalid:border-[#8a1c12]";
const checkRow =
  "flex min-h-11 cursor-pointer items-start gap-3 py-2 text-left text-[0.95rem] leading-snug";
const errorText = "mt-1 text-base font-medium text-[#8a1c12]";

type Errors = Record<string, string>;

/** Field errors keyed `${guestId}.email` / `${guestId}.phone`, from the shared schema. */
function validate(rows: ContactGuest[]): Errors {
  const errors: Errors = {};
  for (const r of rows) {
    const res = guestContactSchema.safeParse({ guestId: r.id, ...r });
    if (res.success) continue;
    for (const issue of res.error.issues) {
      const key = `${r.id}.${String(issue.path[0])}`;
      errors[key] ??= issue.message;
    }
  }
  return errors;
}

/**
 * "Notify me" on the invitation card: the household's adults leave an
 * e-mail and/or phone with explicit consent per channel. Saved on its own
 * (not with the RSVP), so it works before answering too.
 */
export function ContactPreferences({
  guests: initial,
}: {
  guests: ContactGuest[];
}) {
  const [saved, setSaved] = useState(initial);
  const [rows, setRows] = useState(initial);
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"ok" | string | null>(null);
  const [pending, startTransition] = useTransition();
  const t = pl.invitation.contacts;
  if (initial.length === 0) return null;

  const many = saved.length > 1;
  const on = saved.flatMap((g) => {
    const channels = [
      g.emailOptIn && t.channelEmail,
      g.smsOptIn && t.channelSms,
    ].filter(Boolean);
    if (channels.length === 0) return [];
    const what = channels.join(", ");
    return [many ? `${g.name} (${what})` : what];
  });

  function update(id: string, patch: Partial<ContactGuest>) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setStatus(null);
  }

  function submit() {
    const found = validate(rows);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    startTransition(async () => {
      const res = await saveContacts({
        guests: rows.map((r) => ({
          guestId: r.id,
          email: r.email,
          phone: r.phone,
          emailOptIn: r.emailOptIn,
          smsOptIn: r.smsOptIn,
        })),
      });
      if (res.ok) {
        setSaved(rows);
        setStatus("ok");
        return;
      }
      setStatus(
        res.error === "session"
          ? pl.rsvp.sessionExpired
          : res.error === "limited"
            ? pl.invitation.tooManyAttempts
            : pl.common.errorGeneric,
      );
    });
  }

  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={() => {
          setRows(saved);
          setErrors({});
          setStatus(null);
          setOpen(true);
        }}
        className="mx-auto inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-base text-dwor-moss underline decoration-dwor-moss/40 underline-offset-4 hover:text-dwor-ink focus-visible:ring-2 focus-visible:ring-dwor-moss/40 focus-visible:outline-none"
      >
        <BellRing aria-hidden="true" className="size-5 shrink-0" />
        {t.open}
      </button>
      <p className="mx-auto mt-1 max-w-xs text-sm text-balance text-dwor-ink/70 italic">
        {on.length > 0 ? t.hintOn(on.join(", ")) : t.hintOff(many)}
      </p>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className={dialogClass}>
          <DialogTitle className="inv-western text-center text-[1.6rem] leading-tight font-normal">
            {t.title}
          </DialogTitle>
          <DialogDescription className="text-center text-base text-dwor-ink/75 italic">
            {t.lead}{" "}
            <Link
              href="/prywatnosc"
              className="underline decoration-dwor-ink/30 underline-offset-4"
            >
              {t.privacy}
            </Link>
          </DialogDescription>

          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            className="grid gap-5"
          >
            {rows.map((r) => {
              const emailErr = errors[`${r.id}.email`];
              const phoneErr = errors[`${r.id}.phone`];
              return (
                <fieldset key={r.id} className="grid gap-1">
                  {many && (
                    <legend className="mb-1 text-lg font-medium">
                      {r.name}
                    </legend>
                  )}
                  <div>
                    <label
                      htmlFor={`c-email-${r.id}`}
                      className="text-base font-medium"
                    >
                      {t.email}
                    </label>
                    <input
                      id={`c-email-${r.id}`}
                      type="email"
                      inputMode="email"
                      autoComplete={many ? "off" : "email"}
                      value={r.email}
                      maxLength={254}
                      aria-invalid={!!emailErr || undefined}
                      aria-describedby={
                        emailErr ? `c-email-err-${r.id}` : undefined
                      }
                      onChange={(e) => update(r.id, { email: e.target.value })}
                      className={field}
                    />
                    {emailErr && (
                      <p id={`c-email-err-${r.id}`} className={errorText}>
                        {emailErr}
                      </p>
                    )}
                    <label className={checkRow}>
                      <input
                        type="checkbox"
                        checked={r.emailOptIn}
                        onChange={(e) =>
                          update(r.id, { emailOptIn: e.target.checked })
                        }
                        className="mt-0.5 size-6 shrink-0 accent-dwor-moss"
                      />
                      <span>{pl.rsvp.emailConsent}</span>
                    </label>
                  </div>
                  <div>
                    <label
                      htmlFor={`c-phone-${r.id}`}
                      className="text-base font-medium"
                    >
                      {t.phone}
                    </label>
                    <input
                      id={`c-phone-${r.id}`}
                      type="tel"
                      inputMode="tel"
                      autoComplete={many ? "off" : "tel"}
                      value={r.phone}
                      maxLength={20}
                      aria-invalid={!!phoneErr || undefined}
                      aria-describedby={
                        phoneErr ? `c-phone-err-${r.id}` : undefined
                      }
                      onChange={(e) => update(r.id, { phone: e.target.value })}
                      className={field}
                    />
                    {phoneErr && (
                      <p id={`c-phone-err-${r.id}`} className={errorText}>
                        {phoneErr}
                      </p>
                    )}
                    <label className={checkRow}>
                      <input
                        type="checkbox"
                        checked={r.smsOptIn}
                        onChange={(e) =>
                          update(r.id, { smsOptIn: e.target.checked })
                        }
                        className="mt-0.5 size-6 shrink-0 accent-dwor-moss"
                      />
                      <span>{pl.rsvp.smsConsent}</span>
                    </label>
                  </div>
                </fieldset>
              );
            })}

            <div aria-live="polite" className="text-center text-base">
              {status && (
                <p
                  role={status === "ok" ? undefined : "alert"}
                  className={`font-medium ${status === "ok" ? "text-dwor-moss" : "text-[#8a1c12]"}`}
                >
                  {status === "ok" ? t.saved : status}
                </p>
              )}
            </div>

            <div className="grid gap-1 text-center">
              <button type="submit" disabled={pending} className="inv-save">
                {pending ? t.saving : t.save}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="mx-auto inline-flex min-h-11 items-center px-4 text-base text-dwor-ink/70 underline decoration-dwor-ink/25 underline-offset-4 hover:text-dwor-ink"
              >
                {t.close}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
