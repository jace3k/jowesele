import { cn } from "cn";
import type { GroupColor } from "@/lib/validation/invitation-group";

/**
 * Tailwind classes per group colour (literal strings, so Tailwind sees them).
 * `dot` is a decorative swatch; `soft` pairs a tint with text that keeps AA
 * contrast in both themes; `band` is the background of a subgroup. Colour never carries meaning alone: the group's
 * name is always shown next to it.
 */
export const groupColorStyles: Record<
  GroupColor,
  { dot: string; soft: string; band: string }
> = {
  sage: {
    dot: "bg-emerald-600 dark:bg-emerald-400",
    soft: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
    band: "bg-emerald-100/60 dark:bg-emerald-950/50",
  },
  teal: {
    dot: "bg-teal-600 dark:bg-teal-400",
    soft: "bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-200",
    band: "bg-teal-100/60 dark:bg-teal-950/50",
  },
  sky: {
    dot: "bg-sky-600 dark:bg-sky-400",
    soft: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
    band: "bg-sky-100/60 dark:bg-sky-950/50",
  },
  indigo: {
    dot: "bg-indigo-600 dark:bg-indigo-400",
    soft: "bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200",
    band: "bg-indigo-100/60 dark:bg-indigo-950/50",
  },
  plum: {
    dot: "bg-fuchsia-700 dark:bg-fuchsia-400",
    soft: "bg-fuchsia-100 text-fuchsia-900 dark:bg-fuchsia-950 dark:text-fuchsia-200",
    band: "bg-fuchsia-100/60 dark:bg-fuchsia-950/50",
  },
  rose: {
    dot: "bg-rose-600 dark:bg-rose-400",
    soft: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
    band: "bg-rose-100/60 dark:bg-rose-950/50",
  },
  amber: {
    dot: "bg-amber-500 dark:bg-amber-400",
    soft: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
    band: "bg-amber-100/60 dark:bg-amber-950/50",
  },
  slate: {
    dot: "bg-slate-500 dark:bg-slate-400",
    soft: "bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-slate-200",
    band: "bg-slate-200/60 dark:bg-slate-800/60",
  },
};

export function GroupDot({
  color,
  className,
}: {
  color: GroupColor;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-2.5 shrink-0 rounded-full",
        groupColorStyles[color].dot,
        className,
      )}
    />
  );
}

/** Group name with its colour, e.g. in a table row. */
export function GroupChip({
  name,
  color,
  className,
}: {
  name: string;
  color: GroupColor;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
        groupColorStyles[color].soft,
        className,
      )}
    >
      <GroupDot color={color} className="size-2" />
      <span className="truncate">{name}</span>
    </span>
  );
}
