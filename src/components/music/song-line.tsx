import { ExternalLink } from "lucide-react";
import { pl } from "@/content/pl";

const t = pl.music;

export const badge =
  "inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold";

/** Title · artist, an outbound "listen" link and the dedication (guest look). */
export function SongLine({
  title,
  artist,
  link,
  dedication,
  requester,
}: {
  title: string;
  artist: string | null;
  link: string | null;
  dedication?: string | null;
  requester?: string | null;
}) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="font-display text-xl leading-snug font-semibold break-words">
        {title}
        {artist && (
          <span className="font-normal text-dwor-ink/75"> · {artist}</span>
        )}
      </p>
      {requester && (
        <p className="text-base text-dwor-ink/70">{t.by(requester)}</p>
      )}
      {dedication && (
        <p className="rounded-xl border-l-4 border-dwor-gold bg-dwor-cream/60 px-3 py-2 text-base break-words whitespace-pre-line">
          <span className="sr-only">{t.dedication}: </span>
          {dedication}
        </p>
      )}
      {link && (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.listen(title)}
          className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-full px-1 text-base font-semibold text-dwor-moss underline underline-offset-4 hover:text-dwor-ink focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none"
        >
          <ExternalLink aria-hidden className="size-4" />
          {t.listenShort}
        </a>
      )}
    </div>
  );
}
