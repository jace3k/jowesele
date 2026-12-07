"use client";

import { Feather, Hourglass } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { cn } from "cn";
import {
  addEntry,
  type AddEntryResult,
} from "@/app/(guest)/ksiega-gosci/actions";
import { guestCard } from "@/components/guest/guest-page";
import { pl } from "@/content/pl";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import {
  AUTHOR_MAX,
  GUESTBOOK_PROMPTS,
  MAX_ENTRIES_PER_INVITATION,
  guestEntrySchema,
  MESSAGE_MAX,
  type GuestbookPrompt,
} from "@/lib/validation/guestbook";
import { SignaturePad } from "./signature";
import { guestField, guestCta, guestLabel } from "./styles";

const t = pl.guestbook;

type Outcome = Extract<AddEntryResult, { ok: true }>["outcome"];

/**
 * The guestbook form: signature line, writing prompts, message, optional
 * hand-drawn signature and time capsule. Validated with the shared zod schema
 * for UX; the Server Action validates again.
 */
export function GuestbookForm({
  defaultName,
  capsuleDate,
}: {
  defaultName: string;
  /** Formatted first-anniversary date. */
  capsuleDate: string;
}) {
  const router = useRouter();
  const ids = { name: useId(), message: useId(), capsule: useId() };
  const message = useRef<HTMLTextAreaElement>(null);
  const [name, setName] = useState(defaultName);
  const [text, setText] = useState("");
  const [prompt, setPrompt] = useState<GuestbookPrompt | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [padKey, setPadKey] = useState(0);
  const [capsule, setCapsule] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<Outcome | null>(null);
  const [pending, start] = useTransition();

  const pickPrompt = (key: GuestbookPrompt) => {
    const starter = t.prompts[key].starter;
    const previous = prompt ? t.prompts[prompt].starter : null;
    setPrompt(key);
    // Replace an untouched starter; otherwise put the new one in front.
    setText((cur) =>
      !cur.trim() || cur === previous ? starter : `${starter}${cur}`,
    );
    requestAnimationFrame(() => {
      const el = message.current;
      if (el) {
        el.focus();
        el.setSelectionRange(starter.length, starter.length);
      }
    });
  };

  const submit = () => {
    const input = {
      authorName: name,
      message: text,
      prompt,
      signature,
      capsule,
    };
    const parsed = guestEntrySchema.safeParse(input);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setFormError(t.fixFields);
      return;
    }
    start(async () => {
      const res = await addEntry(input);
      if (res.ok) {
        setDone(res.outcome);
        setErrors({});
        setFormError(null);
        setText("");
        setPrompt(null);
        setSignature(null);
        setPadKey((k) => k + 1);
        setCapsule(false);
        router.refresh();
        return;
      }
      setErrors(res.fields ?? {});
      setFormError(
        res.error === "fields"
          ? t.fixFields
          : res.error === "rate"
            ? t.rateLimited
            : res.error === "session"
              ? t.sessionExpired
              : res.error === "limit"
                ? t.limitReached(MAX_ENTRIES_PER_INVITATION)
                : res.error === "closed"
                  ? t.disabled
                  : t.saveFailed,
      );
    });
  };

  if (done) {
    return (
      <section
        className={cn(guestCard, "space-y-4 text-center")}
        aria-live="polite"
      >
        <Feather aria-hidden className="mx-auto size-10 text-dwor-gold" />
        <p className="text-xl font-semibold">
          {done === "capsule"
            ? t.thanksCapsule
            : done === "published"
              ? t.thanksPublished
              : t.thanksPending}
        </p>
        <button
          type="button"
          className={guestCta}
          onClick={() => setDone(null)}
        >
          {t.writeAnother}
        </button>
      </section>
    );
  }

  const left = MESSAGE_MAX - text.length;

  return (
    <form
      className={cn(guestCard, "space-y-5")}
      aria-labelledby={`${ids.message}-title`}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <h2
        id={`${ids.message}-title`}
        className="font-display text-2xl font-semibold"
      >
        {t.formTitle}
      </h2>

      <div className="space-y-1">
        <label htmlFor={ids.name} className={guestLabel}>
          {t.nameLabel}
        </label>
        <p id={`${ids.name}-hint`} className="text-base text-dwor-ink/70">
          {t.nameHint}
        </p>
        <input
          id={ids.name}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={AUTHOR_MAX}
          autoComplete="name"
          placeholder={t.namePlaceholder}
          aria-invalid={errors.authorName ? true : undefined}
          aria-describedby={`${ids.name}-hint ${errors.authorName ? `${ids.name}-err` : ""}`}
          className={guestField}
        />
        {errors.authorName && (
          <p id={`${ids.name}-err`} className="text-base text-red-800">
            {errors.authorName}
          </p>
        )}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-base text-dwor-ink/80">{t.promptsLabel}</legend>
        <div className="flex flex-wrap gap-2">
          {GUESTBOOK_PROMPTS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={prompt === key}
              onClick={() => pickPrompt(key)}
              className={cn(
                "min-h-11 rounded-full border px-4 text-base transition-colors focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none",
                prompt === key
                  ? "border-dwor-moss bg-dwor-moss font-semibold text-dwor-cream"
                  : "border-dwor-ink/25 bg-white hover:border-dwor-moss",
              )}
            >
              {t.prompts[key].label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-1">
        <label htmlFor={ids.message} className={guestLabel}>
          {t.messageLabel}
        </label>
        <textarea
          id={ids.message}
          ref={message}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MESSAGE_MAX}
          rows={6}
          placeholder={t.messagePlaceholder}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={`${ids.message}-count ${errors.message ? `${ids.message}-err` : ""}`}
          className={cn(guestField, "min-h-40 py-3 leading-relaxed")}
        />
        <div className="flex justify-between gap-3">
          {errors.message ? (
            <p id={`${ids.message}-err`} className="text-base text-red-800">
              {errors.message}
            </p>
          ) : (
            <span />
          )}
          <p
            id={`${ids.message}-count`}
            className={cn(
              "text-base tabular-nums",
              left < 100 ? "text-red-800" : "text-dwor-ink/60",
            )}
          >
            {t.charsLeft(left)}
          </p>
        </div>
      </div>

      <div className="space-y-1">
        <p className={guestLabel}>{t.signatureLabel}</p>
        <SignaturePad key={padKey} value={signature} onChange={setSignature} />
      </div>

      <div className="flex gap-3 rounded-xl bg-dwor-cream/60 p-3">
        <input
          id={ids.capsule}
          type="checkbox"
          checked={capsule}
          onChange={(e) => setCapsule(e.target.checked)}
          aria-describedby={`${ids.capsule}-hint`}
          className="mt-1 size-6 shrink-0 accent-dwor-moss"
        />
        <div>
          <label
            htmlFor={ids.capsule}
            className="flex min-h-8 items-center gap-2 text-lg font-semibold"
          >
            <Hourglass aria-hidden className="size-5 text-dwor-moss" />
            {t.capsuleLabel}
          </label>
          <p id={`${ids.capsule}-hint`} className="text-base text-dwor-ink/75">
            {t.capsuleHint(capsuleDate)}
          </p>
        </div>
      </div>

      {formError && (
        <p role="alert" className="text-base font-semibold text-red-800">
          {formError}
        </p>
      )}

      <button type="submit" className={guestCta} disabled={pending}>
        <Feather aria-hidden className="size-6" />
        {pending ? t.submitting : t.submit}
      </button>
    </form>
  );
}
