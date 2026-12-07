"use client";

import { Hourglass, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { cn } from "cn";
import {
  deleteOwnEntry,
  updateOwnEntry,
} from "@/app/(guest)/ksiega-gosci/actions";
import { pl } from "@/content/pl";
import { formatIsoDay } from "@/lib/dates";
import type { OwnEntry } from "@/lib/guestbook/queries";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import {
  AUTHOR_MAX,
  guestEntryUpdateSchema,
  MESSAGE_MAX,
} from "@/lib/validation/guestbook";
import { EntryCard } from "./entry-card";
import { guestCta, guestField, guestLabel, guestTextButton } from "./styles";

const t = pl.guestbook;

const statusStyle = {
  pending: "bg-amber-100 text-amber-950",
  approved: "bg-emerald-100 text-emerald-950",
  hidden: "bg-stone-200 text-stone-900",
} as const;

/** The household's own entries with status, edit (while allowed) and delete. */
export function OwnEntries({ entries }: { entries: OwnEntry[] }) {
  const [message, setMessage] = useState<string | null>(null);
  if (entries.length === 0) return null;
  return (
    <section className="space-y-4" aria-labelledby="own-entries-title">
      <h2
        id="own-entries-title"
        className="font-display text-3xl font-semibold"
      >
        {t.ownTitle}
      </h2>
      <p
        aria-live="polite"
        className="text-base font-semibold text-dwor-moss empty:hidden"
      >
        {message ?? ""}
      </p>
      <ul className="space-y-4">
        {entries.map((entry) => (
          <li key={entry.id}>
            <OwnEntryItem entry={entry} onDone={setMessage} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function OwnEntryItem({
  entry,
  onDone,
}: {
  entry: OwnEntry;
  onDone: (msg: string) => void;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();

  const badge = entry.sealedUntil ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-dwor-moss/15 px-3 py-1 text-sm font-semibold text-dwor-night">
      <Hourglass aria-hidden className="size-4" />
      {t.status.capsule(formatIsoDay(entry.sealedUntil))}
    </span>
  ) : (
    <span
      className={cn(
        "rounded-full px-3 py-1 text-sm font-semibold",
        statusStyle[entry.status],
      )}
    >
      {t.status[entry.status]}
    </span>
  );

  if (editing) {
    return (
      <EditForm
        entry={entry}
        onCancel={() => setEditing(false)}
        onSaved={() => {
          setEditing(false);
          onDone(t.saved);
          router.refresh();
        }}
      />
    );
  }

  return (
    <EntryCard
      entry={entry}
      badge={badge}
      footer={
        <div className="flex flex-wrap gap-2 border-t border-dwor-ink/10 pt-2">
          {entry.editable && (
            <button
              type="button"
              className={guestTextButton}
              onClick={() => setEditing(true)}
            >
              <Pencil aria-hidden className="size-5" />
              {t.edit}
            </button>
          )}
          <button
            type="button"
            className={guestTextButton}
            disabled={pending}
            onClick={() => {
              if (!window.confirm(t.deleteConfirm)) return;
              start(async () => {
                const res = await deleteOwnEntry(entry.id);
                onDone(res.ok ? t.deleted : t.saveFailed);
                router.refresh();
              });
            }}
          >
            <Trash2 aria-hidden className="size-5" />
            {t.delete}
          </button>
        </div>
      }
    />
  );
}

function EditForm({
  entry,
  onCancel,
  onSaved,
}: {
  entry: OwnEntry;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const id = useId();
  const [name, setName] = useState(entry.authorName);
  const [text, setText] = useState(entry.message);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const save = () => {
    const input = {
      id: entry.id,
      authorName: name,
      message: text,
      signature: entry.signature,
    };
    const parsed = guestEntryUpdateSchema.safeParse(input);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    start(async () => {
      const res = await updateOwnEntry(input);
      if (res.ok) return onSaved();
      setErrors(res.fields ?? {});
      setError(res.error === "locked" ? t.saveFailed : t.fixFields);
    });
  };

  return (
    <form
      className="space-y-4 rounded-2xl border border-dwor-moss bg-white p-5 shadow-sm"
      aria-label={t.editTitle}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="space-y-1">
        <label htmlFor={`${id}-name`} className={guestLabel}>
          {t.nameLabel}
        </label>
        <input
          id={`${id}-name`}
          value={name}
          maxLength={AUTHOR_MAX}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={errors.authorName ? true : undefined}
          className={guestField}
        />
        {errors.authorName && (
          <p className="text-base text-red-800">{errors.authorName}</p>
        )}
      </div>
      <div className="space-y-1">
        <label htmlFor={`${id}-msg`} className={guestLabel}>
          {t.messageLabel}
        </label>
        <textarea
          id={`${id}-msg`}
          value={text}
          rows={6}
          maxLength={MESSAGE_MAX}
          onChange={(e) => setText(e.target.value)}
          aria-invalid={errors.message ? true : undefined}
          className={cn(guestField, "min-h-40 py-3 leading-relaxed")}
        />
        {errors.message && (
          <p className="text-base text-red-800">{errors.message}</p>
        )}
      </div>
      {error && (
        <p role="alert" className="text-base font-semibold text-red-800">
          {error}
        </p>
      )}
      <button type="submit" className={guestCta} disabled={pending}>
        {pending ? t.submitting : t.save}
      </button>
      <button
        type="button"
        className={cn(guestTextButton, "w-full justify-center")}
        onClick={onCancel}
      >
        {t.cancel}
      </button>
    </form>
  );
}
