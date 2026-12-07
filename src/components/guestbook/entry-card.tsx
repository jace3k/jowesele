import { Pin } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "cn";
import { guestCard } from "@/components/guest/guest-page";
import { pl } from "@/content/pl";
import { formatDate } from "@/lib/dates";
import type { GuestbookPrompt } from "@/lib/validation/guestbook";
import { SignatureView } from "./signature";

const t = pl.guestbook;

export type EntryCardData = {
  authorName: string;
  message: string;
  prompt: GuestbookPrompt | null;
  signature: string | null;
  pinned?: boolean;
  coupleReply: string | null;
  createdAt: string;
};

/** One guestbook entry as a cream card: prompt, message, signature, reply. */
export function EntryCard({
  entry,
  badge,
  footer,
  className,
}: {
  entry: EntryCardData;
  /** Status line above the message (own entries). */
  badge?: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        guestCard,
        "space-y-3",
        entry.pinned && "border-dwor-gold ring-2 ring-dwor-gold/40",
        className,
      )}
    >
      {(entry.pinned || badge) && (
        <div className="flex flex-wrap items-center gap-2">
          {entry.pinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-dwor-gold/25 px-3 py-1 text-sm font-semibold text-dwor-night">
              <Pin aria-hidden className="size-4" />
              {t.pinned}
            </span>
          )}
          {badge}
        </div>
      )}
      {entry.prompt && (
        <p className="text-sm font-semibold tracking-wide text-dwor-moss uppercase">
          {t.prompts[entry.prompt].label}
        </p>
      )}
      <p className="font-display text-xl leading-relaxed whitespace-pre-line">
        {entry.message}
      </p>
      <footer className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div>
          {entry.signature && (
            <SignatureView d={entry.signature} name={entry.authorName} />
          )}
          <p className="text-lg font-semibold">— {entry.authorName}</p>
        </div>
        <time dateTime={entry.createdAt} className="text-base text-dwor-ink/65">
          {formatDate(new Date(entry.createdAt))}
        </time>
      </footer>
      {entry.coupleReply && (
        <div className="rounded-xl border-l-4 border-dwor-gold bg-dwor-cream/60 px-4 py-3">
          <p className="text-sm font-semibold text-dwor-moss">
            {t.coupleReply}
          </p>
          <p className="text-lg whitespace-pre-line">{entry.coupleReply}</p>
        </div>
      )}
      {footer}
    </article>
  );
}
