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
  brown: {
    dot: "bg-amber-900 dark:bg-amber-700",
    soft: "bg-amber-900/15 text-amber-950 dark:bg-amber-900/40 dark:text-amber-100",
    band: "bg-amber-900/12 dark:bg-amber-900/25",
  },
  orange: {
    dot: "bg-orange-600 dark:bg-orange-400",
    soft: "bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200",
    band: "bg-orange-100/60 dark:bg-orange-950/50",
  },
  yellow: {
    dot: "bg-yellow-400 dark:bg-yellow-300",
    soft: "bg-yellow-100 text-yellow-900 dark:bg-yellow-950 dark:text-yellow-200",
    band: "bg-yellow-100/60 dark:bg-yellow-950/50",
  },
  lime: {
    dot: "bg-lime-600 dark:bg-lime-400",
    soft: "bg-lime-100 text-lime-900 dark:bg-lime-950 dark:text-lime-200",
    band: "bg-lime-100/60 dark:bg-lime-950/50",
  },
  cyan: {
    dot: "bg-cyan-500 dark:bg-cyan-300",
    soft: "bg-cyan-100 text-cyan-900 dark:bg-cyan-950 dark:text-cyan-200",
    band: "bg-cyan-100/60 dark:bg-cyan-950/50",
  },
  blue: {
    dot: "bg-blue-600 dark:bg-blue-400",
    soft: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200",
    band: "bg-blue-100/60 dark:bg-blue-950/50",
  },
  violet: {
    dot: "bg-violet-600 dark:bg-violet-400",
    soft: "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200",
    band: "bg-violet-100/60 dark:bg-violet-950/50",
  },
  pink: {
    dot: "bg-pink-500 dark:bg-pink-400",
    soft: "bg-pink-100 text-pink-900 dark:bg-pink-950 dark:text-pink-200",
    band: "bg-pink-100/60 dark:bg-pink-950/50",
  },
};

/** Tick on a colour's dot, readable on light and dark swatches. */
export const groupTick = (color: GroupColor) =>
  color === "yellow" ? "text-black" : "text-white dark:text-black";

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
