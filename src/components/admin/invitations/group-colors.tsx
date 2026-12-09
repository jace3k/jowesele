import { cn } from "cn";
import type { GroupColor } from "@/lib/validation/invitation-group";

/**
 * Tailwind classes per group colour (literal strings, so Tailwind sees them).
 * `dot` is a decorative swatch; `soft` pairs a tint with text that keeps AA
 * contrast in both themes; `frame` outlines a subgroup. Colour never carries meaning alone: the group's
 * name is always shown next to it.
 */
export const groupColorStyles: Record<
  GroupColor,
  { dot: string; soft: string; frame: string }
> = {
  sage: {
    dot: "bg-emerald-600 dark:bg-emerald-400",
    soft: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
    frame:
      "border-emerald-600/40 border-l-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:border-emerald-400/40 dark:border-l-emerald-400",
  },
  teal: {
    dot: "bg-teal-600 dark:bg-teal-400",
    soft: "bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-200",
    frame:
      "border-teal-600/40 border-l-teal-600 bg-teal-50 dark:bg-teal-950/50 dark:border-teal-400/40 dark:border-l-teal-400",
  },
  sky: {
    dot: "bg-sky-600 dark:bg-sky-400",
    soft: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
    frame:
      "border-sky-600/40 border-l-sky-600 bg-sky-50 dark:bg-sky-950/50 dark:border-sky-400/40 dark:border-l-sky-400",
  },
  indigo: {
    dot: "bg-indigo-600 dark:bg-indigo-400",
    soft: "bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200",
    frame:
      "border-indigo-600/40 border-l-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:border-indigo-400/40 dark:border-l-indigo-400",
  },
  plum: {
    dot: "bg-fuchsia-700 dark:bg-fuchsia-400",
    soft: "bg-fuchsia-100 text-fuchsia-900 dark:bg-fuchsia-950 dark:text-fuchsia-200",
    frame:
      "border-fuchsia-700/40 border-l-fuchsia-700 bg-fuchsia-50 dark:bg-fuchsia-950/50 dark:border-fuchsia-400/40 dark:border-l-fuchsia-400",
  },
  rose: {
    dot: "bg-rose-600 dark:bg-rose-400",
    soft: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
    frame:
      "border-rose-600/40 border-l-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:border-rose-400/40 dark:border-l-rose-400",
  },
  amber: {
    dot: "bg-amber-500 dark:bg-amber-400",
    soft: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
    frame:
      "border-amber-500/40 border-l-amber-500 bg-amber-50 dark:bg-amber-950/50 dark:border-amber-400/40 dark:border-l-amber-400",
  },
  slate: {
    dot: "bg-slate-500 dark:bg-slate-400",
    soft: "bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-slate-200",
    frame:
      "border-slate-500/40 border-l-slate-500 bg-slate-100 dark:bg-slate-800/60 dark:border-slate-400/40 dark:border-l-slate-400",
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
