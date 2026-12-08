import { pl } from "@/content/pl";
import type { AdminPhotoStats } from "@/lib/photos/queries";

const s = pl.admin.photos.stats;

const sizeFmt = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 1 });

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${sizeFmt.format(bytes / 1024)} KB`;
  if (bytes < 1024 ** 3) return `${sizeFmt.format(bytes / 1024 ** 2)} MB`;
  return `${sizeFmt.format(bytes / 1024 ** 3)} GB`;
}

/** Headline figures above the photo grid. */
export function PhotoStats({
  stats,
  freeBytes,
  lowDiskBytes,
}: {
  stats: AdminPhotoStats;
  /** Free space on the uploads volume; null when unknown. */
  freeBytes: number | null;
  /** Below this the free-space figure turns red (uploads stop at half). */
  lowDiskBytes: number;
}) {
  const items = [
    { label: s.visible, value: String(stats.ready) },
    { label: s.hidden, value: String(stats.hidden) },
    { label: s.processing, value: String(stats.processing) },
    { label: s.failed, value: String(stats.failed), warn: stats.failed > 0 },
    { label: s.size, value: formatBytes(stats.bytes) },
    ...(freeBytes === null
      ? []
      : [
          {
            label: s.free,
            value: formatBytes(freeBytes),
            warn: freeBytes < lowDiskBytes,
          },
        ]),
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border bg-card px-4 py-3 shadow-xs"
        >
          <dt className="text-sm text-muted-foreground">{item.label}</dt>
          <dd
            className={
              item.warn
                ? "text-2xl font-semibold text-destructive tabular-nums"
                : "text-2xl font-semibold tabular-nums"
            }
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
