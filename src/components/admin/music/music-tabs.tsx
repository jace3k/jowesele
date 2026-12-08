import { Disc3, ListMusic, Sparkles } from "lucide-react";
import Link from "next/link";
import { cn } from "cn";
import { pl } from "@/content/pl";

const t = pl.admin.music.tabs;

const TABS = [
  { key: "requests", href: "/admin/muzyka", icon: ListMusic },
  { key: "moments", href: "/admin/muzyka/momenty", icon: Sparkles },
  { key: "dj", href: "/admin/muzyka/dj", icon: Disc3 },
] as const;

export type MusicTab = (typeof TABS)[number]["key"];

/** Section switch of the music area (links, so each view has its own URL). */
export function MusicTabs({
  active,
  counts,
}: {
  active: MusicTab;
  counts?: Partial<Record<MusicTab, number>>;
}) {
  return (
    <nav aria-label={t.label} className="-mx-1 overflow-x-auto px-1">
      <ul className="inline-flex gap-1 rounded-lg bg-muted p-1">
        {TABS.map(({ key, href, icon: Icon }) => {
          const current = key === active;
          return (
            <li key={key}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "inline-flex h-11 items-center gap-2 rounded-md px-3 text-base font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:h-9 md:text-sm",
                  current && "bg-background text-foreground shadow-xs",
                )}
              >
                <Icon aria-hidden className="size-4" />
                {t[key]}
                {counts?.[key] !== undefined && (
                  <span className="text-muted-foreground tabular-nums">
                    {counts[key]}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
