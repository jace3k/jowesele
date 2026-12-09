"use client";

import { Check } from "lucide-react";
import { useId } from "react";
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { cn } from "cn";
import { pl } from "@/content/pl";
import {
  type GroupColor,
  groupColors,
} from "@/lib/validation/invitation-group";
import { GroupDot, groupColorStyles } from "./group-colors";

const g = pl.admin.invitations.groups;

/** A subgroup in a menu; it has no name, so its first tile identifies it. */
export type SubgroupOption = { id: string; color: GroupColor; label: string };

/** Colour swatches as menu items. */
export function SubgroupColorItems({
  label,
  value,
  onPick,
}: {
  label: string;
  value?: GroupColor;
  onPick: (color: GroupColor) => void;
}) {
  const id = useId();
  return (
    <DropdownMenuGroup aria-labelledby={id}>
      <DropdownMenuLabel id={id}>{label}</DropdownMenuLabel>
      <div className="grid grid-cols-4 justify-items-center">
        {groupColors.map((c) => (
          <DropdownMenuItem
            key={c}
            aria-label={c === value ? g.colorChosen(g.colors[c]) : g.colors[c]}
            title={g.colors[c]}
            className="grid size-11 place-items-center rounded-full p-0"
            onSelect={() => onPick(c)}
          >
            <span
              className={cn(
                "grid size-7 place-items-center rounded-full",
                groupColorStyles[c].dot,
              )}
            >
              {c === value && (
                <Check aria-hidden className="text-white dark:text-black" />
              )}
            </span>
          </DropdownMenuItem>
        ))}
      </div>
    </DropdownMenuGroup>
  );
}

/** Existing subgroups, "no subgroup", and a new one by colour. */
export function SubgroupItems({
  options,
  current,
  onPick,
  onCreate,
}: {
  options: SubgroupOption[];
  /** The subgroup the tile is in; undefined = several tiles, unknown. */
  current?: string | null;
  onPick: (id: string | null) => void;
  onCreate: (color: GroupColor) => void;
}) {
  return (
    <>
      <SubgroupColorItems label={g.subgroupNew} onPick={onCreate} />
      {options.length > 0 && <DropdownMenuSeparator />}
      {options.map((o) => (
        <DropdownMenuItem
          key={o.id}
          className="min-h-11 md:min-h-8"
          disabled={o.id === current}
          onSelect={() => onPick(o.id)}
        >
          <GroupDot color={o.color} />
          <span className="sr-only">{g.colors[o.color]}:</span>
          <span className="max-w-56 truncate">{o.label}</span>
        </DropdownMenuItem>
      ))}
      {options.length > 0 && current !== null && (
        <DropdownMenuItem
          className="min-h-11 md:min-h-8"
          onSelect={() => onPick(null)}
        >
          <span
            aria-hidden
            className="size-2.5 shrink-0 rounded-full border-2 border-muted-foreground"
          />
          {g.subgroupNone}
        </DropdownMenuItem>
      )}
    </>
  );
}
