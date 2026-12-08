"use client";

import { Ban, Music, Music2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { cn } from "cn";
import { addSong, type AddSongResult } from "@/app/(guest)/muzyka/actions";
import { guestCard } from "@/components/guest/guest-page";
import {
  guestCta,
  guestField,
  guestLabel,
} from "@/components/guestbook/styles";
import { pl } from "@/content/pl";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import {
  ARTIST_MAX,
  DEDICATION_MAX,
  GUEST_SONG_KINDS,
  guestSongSchema,
  LINK_MAX,
  NAME_MAX,
  TITLE_MAX,
} from "@/lib/validation/music";

const t = pl.music;

type Kind = (typeof GUEST_SONG_KINDS)[number];
type Outcome = Extract<AddSongResult, { ok: true }>["outcome"];

function Err({ id, msg }: { id: string; msg?: string }) {
  return msg ? (
    <p id={id} className="text-base text-red-800">
      {msg}
    </p>
  ) : null;
}

/**
 * The request form: wish type, title, artist, optional streaming link,
 * dedication and (table-QR guests) a name. Validated with the shared schema
 * for UX; the Server Action validates again and parses the link.
 */
export function SongForm({
  askName,
  limitNote,
}: {
  /** Table-QR guests may sign their request. */
  askName: boolean;
  /** "You can add N more" line, when there is a limit. */
  limitNote: string | null;
}) {
  const router = useRouter();
  const id = useId();
  const f = (name: string) => `${id}-${name}`;
  const [kind, setKind] = useState<Kind>("request");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [link, setLink] = useState("");
  const [dedication, setDedication] = useState("");
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<Outcome | null>(null);
  const [pending, start] = useTransition();

  const describe = (name: string, hint?: boolean) =>
    [hint ? f(`${name}-hint`) : "", errors[name] ? f(`${name}-err`) : ""]
      .filter(Boolean)
      .join(" ") || undefined;

  const submit = () => {
    const input = {
      kind,
      title,
      artist,
      link,
      dedication: kind === "request" ? dedication : "",
      requesterName: askName ? name : "",
    };
    const parsed = guestSongSchema.safeParse(input);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setFormError(t.fixFields);
      return;
    }
    start(async () => {
      const res = await addSong(input);
      if (res.ok) {
        setDone(res.outcome);
        setErrors({});
        setFormError(null);
        setTitle("");
        setArtist("");
        setLink("");
        setDedication("");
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
              : res.error === "closed"
                ? t.disabled
                : res.error === "deadline" || res.error === "limit"
                  ? null
                  : t.saveFailed,
      );
      // Deadline or limit reached meanwhile: the refreshed page explains it.
      if (res.error === "deadline" || res.error === "limit") router.refresh();
    });
  };

  if (done) {
    return (
      <section
        className={cn(guestCard, "space-y-4 text-center")}
        aria-live="polite"
      >
        <Music2 aria-hidden className="mx-auto size-10 text-dwor-gold" />
        <p className="text-xl font-semibold">
          {done === "avoid"
            ? t.thanksAvoid
            : done === "voted"
              ? t.thanksVoted
              : done === "published"
                ? t.thanksPublished
                : t.thanksPending}
        </p>
        <button
          type="button"
          className={guestCta}
          onClick={() => setDone(null)}
        >
          {t.another}
        </button>
      </section>
    );
  }

  return (
    <form
      className={cn(guestCard, "space-y-5")}
      aria-labelledby={f("title-h")}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="space-y-1">
        <h2 id={f("title-h")} className="font-display text-2xl font-semibold">
          {t.formTitle}
        </h2>
        {limitNote && <p className="text-base text-dwor-ink/75">{limitNote}</p>}
      </div>

      <fieldset className="space-y-2">
        <legend className={guestLabel}>{t.kindLabel}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {GUEST_SONG_KINDS.map((k) => {
            const Icon = k === "request" ? Music : Ban;
            const on = kind === k;
            return (
              <label
                key={k}
                className={cn(
                  "flex min-h-11 cursor-pointer gap-3 rounded-xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-dwor-gold",
                  on
                    ? "border-dwor-moss bg-dwor-moss/10"
                    : "border-dwor-ink/25 bg-white hover:border-dwor-moss",
                )}
              >
                <input
                  type="radio"
                  name={f("kind")}
                  value={k}
                  checked={on}
                  onChange={() => setKind(k)}
                  className="mt-1 size-5 shrink-0 accent-dwor-moss"
                />
                <span className="space-y-0.5">
                  <span className="flex items-center gap-2 text-lg font-semibold">
                    <Icon aria-hidden className="size-5 text-dwor-moss" />
                    {t.kinds[k].label}
                  </span>
                  <span className="block text-base text-dwor-ink/75">
                    {t.kinds[k].hint}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-1">
        <label htmlFor={f("title")} className={guestLabel}>
          {t.titleLabel}
        </label>
        <input
          id={f("title")}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={TITLE_MAX}
          placeholder={t.titlePlaceholder}
          autoComplete="off"
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={describe("title")}
          className={guestField}
        />
        <Err id={f("title-err")} msg={errors.title} />
      </div>

      <div className="space-y-1">
        <label htmlFor={f("artist")} className={guestLabel}>
          {t.artistLabel}
        </label>
        <input
          id={f("artist")}
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          maxLength={ARTIST_MAX}
          placeholder={t.artistPlaceholder}
          autoComplete="off"
          aria-invalid={errors.artist ? true : undefined}
          aria-describedby={describe("artist")}
          className={guestField}
        />
        <Err id={f("artist-err")} msg={errors.artist} />
      </div>

      <div className="space-y-1">
        <label htmlFor={f("link")} className={guestLabel}>
          {t.linkLabel}
        </label>
        <p id={f("link-hint")} className="text-base text-dwor-ink/70">
          {t.linkHint}
        </p>
        <input
          id={f("link")}
          type="url"
          inputMode="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          maxLength={LINK_MAX}
          placeholder={t.linkPlaceholder}
          autoComplete="off"
          aria-invalid={errors.link ? true : undefined}
          aria-describedby={describe("link", true)}
          className={guestField}
        />
        <Err id={f("link-err")} msg={errors.link} />
      </div>

      {kind === "request" && (
        <div className="space-y-1">
          <label htmlFor={f("dedication")} className={guestLabel}>
            {t.dedicationLabel}
          </label>
          <p id={f("dedication-hint")} className="text-base text-dwor-ink/70">
            {t.dedicationHint}
          </p>
          <textarea
            id={f("dedication")}
            value={dedication}
            onChange={(e) => setDedication(e.target.value)}
            maxLength={DEDICATION_MAX}
            rows={2}
            aria-invalid={errors.dedication ? true : undefined}
            aria-describedby={describe("dedication", true)}
            className={cn(guestField, "min-h-20 py-3 leading-relaxed")}
          />
          <div className="flex justify-between gap-3">
            <Err id={f("dedication-err")} msg={errors.dedication} />
            <p className="ml-auto text-base text-dwor-ink/60 tabular-nums">
              {t.charsLeft(DEDICATION_MAX - dedication.length)}
            </p>
          </div>
        </div>
      )}

      {askName && (
        <div className="space-y-1">
          <label htmlFor={f("name")} className={guestLabel}>
            {t.nameLabel}
          </label>
          <input
            id={f("name")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={NAME_MAX}
            placeholder={t.namePlaceholder}
            autoComplete="name"
            aria-invalid={errors.requesterName ? true : undefined}
            aria-describedby={describe("requesterName")}
            className={guestField}
          />
          <Err id={f("requesterName-err")} msg={errors.requesterName} />
        </div>
      )}

      {formError && (
        <p role="alert" className="text-base font-semibold text-red-800">
          {formError}
        </p>
      )}

      <button type="submit" className={guestCta} disabled={pending}>
        <Music2 aria-hidden className="size-6" />
        {pending ? t.submitting : t.submit}
      </button>
    </form>
  );
}
