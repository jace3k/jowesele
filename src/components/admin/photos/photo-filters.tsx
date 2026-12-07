import Link from "next/link";
import { cn } from "cn";
import { pl } from "@/content/pl";
import type { AdminPhotoStats } from "@/lib/photos/queries";
import {
  ADMIN_PHOTO_FILTERS,
  type AdminPhotoFilter,
} from "@/lib/validation/photos";

const f = pl.admin.photos.filters;

function countFor(filter: AdminPhotoFilter, s: AdminPhotoStats): number {
  switch (filter) {
    case "visible":
      return s.ready;
    case "hidden":
      return s.hidden;
    case "issues":
      return s.processing + s.failed;
    case "all":
      return s.ready + s.hidden + s.processing + s.failed;
  }
}

/** Status filter as plain links (`?status=`), so each view is shareable and back-button friendly. */
export function PhotoFilters({
  active,
  stats,
}: {
  active: AdminPhotoFilter;
  stats: AdminPhotoStats;
}) {
  return (
    <nav aria-label={f.label} className="-mx-1 overflow-x-auto px-1">
      <ul className="inline-flex gap-1 rounded-lg bg-muted p-1">
        {ADMIN_PHOTO_FILTERS.map((filter) => {
          const current = filter === active;
          return (
            <li key={filter}>
              <Link
                href={
                  filter === "visible"
                    ? "/admin/zdjecia"
                    : `/admin/zdjecia?status=${filter}`
                }
                aria-current={current ? "page" : undefined}
                className={cn(
                  "inline-flex h-11 items-center gap-2 rounded-md px-3 text-base font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:h-8 md:text-sm",
                  current && "bg-background text-foreground shadow-xs",
                )}
              >
                {f[filter]}
                <span className="text-muted-foreground tabular-nums">
                  {countFor(filter, stats)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
