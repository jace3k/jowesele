import type { InvitationSubgroup } from "@/lib/admin/invitations";
import type { BoardLayout } from "@/lib/validation/invitation-group";

type Item = { id: string; subgroupId: string | null };

/** One section of the group board: its subgroups, then the loose tiles. */
export type SectionLayout<T extends Item> = {
  groupId: string | null;
  subgroups: (InvitationSubgroup & { items: T[] })[];
  loose: T[];
};

/** Arranges one group's tiles; subgroups with nothing to show are left out. */
export function sectionLayout<T extends Item>(
  groupId: string | null,
  items: T[],
  subgroups: InvitationSubgroup[],
): SectionLayout<T> {
  const own = subgroups.filter((s) => s.groupId === groupId);
  const ownIds = new Set(own.map((s) => s.id));
  return {
    groupId,
    subgroups: own
      .map((s) => ({ ...s, items: items.filter((i) => i.subgroupId === s.id) }))
      .filter((s) => s.items.length > 0),
    loose: items.filter((i) => !i.subgroupId || !ownIds.has(i.subgroupId)),
  };
}

function insertBefore<T extends { id: string }>(
  list: T[],
  item: T,
  beforeId: string | null,
): T[] {
  const rest = list.filter((x) => x.id !== item.id);
  const i = rest.findIndex((x) => x.id === beforeId);
  return rest.toSpliced(i < 0 ? rest.length : i, 0, item);
}

/** Puts a tile in a subgroup (null = loose), before another one or last. */
export function placeTile<T extends Item>(
  layout: SectionLayout<T>,
  id: string,
  subgroupId: string | null,
  beforeId: string | null,
): SectionLayout<T> {
  const tile = [...layout.subgroups.flatMap((s) => s.items), ...layout.loose] //
    .find((i) => i.id === id);
  if (!tile || id === beforeId) return layout;
  const arrange = (bucket: string | null, items: T[]) =>
    bucket === subgroupId
      ? insertBefore(items, { ...tile, subgroupId }, beforeId)
      : items.filter((i) => i.id !== id);
  return {
    ...layout,
    subgroups: layout.subgroups
      .map((s) => ({ ...s, items: arrange(s.id, s.items) }))
      .filter((s) => s.items.length > 0),
    loose: arrange(null, layout.loose),
  };
}

/** Puts a subgroup before another one, or last. */
export function placeSubgroup<T extends Item>(
  layout: SectionLayout<T>,
  id: string,
  beforeId: string | null,
): SectionLayout<T> {
  const subgroup = layout.subgroups.find((s) => s.id === id);
  if (!subgroup || id === beforeId) return layout;
  return {
    ...layout,
    subgroups: insertBefore(layout.subgroups, subgroup, beforeId),
  };
}

/** The id a dragged item lands before when dropped on one side of `overId`. */
export function dropBefore(
  list: { id: string }[],
  draggedId: string,
  overId: string,
  after: boolean,
): string | null {
  const rest = list.filter((x) => x.id !== draggedId);
  const i = rest.findIndex((x) => x.id === overId);
  return rest[after ? i + 1 : i]?.id ?? null;
}

/** The id to land before when moving one place up or down. */
export function stepBefore(
  list: { id: string }[],
  id: string,
  by: -1 | 1,
): string | null {
  const i = list.findIndex((x) => x.id === id);
  return (by === -1 ? list[i - 1] : list[i + 2])?.id ?? null;
}

export type BoardState<T extends Item> = {
  invitations: T[];
  subgroups: InvitationSubgroup[];
};

/** The whole board with one section rearranged (shown until the save lands). */
export function applyLayout<T extends Item>(
  state: BoardState<T>,
  layout: SectionLayout<T>,
): BoardState<T> {
  const tiles: T[] = [
    ...layout.subgroups.flatMap((s) => s.items),
    ...layout.loose,
  ];
  const moved = new Set(tiles.map((i) => i.id));
  const order = layout.subgroups.map((s) => s.id);
  return {
    invitations: [
      ...state.invitations.filter((i) => !moved.has(i.id)),
      ...tiles,
    ],
    subgroups: state.subgroups.toSorted((a, b) =>
      a.groupId === layout.groupId && b.groupId === layout.groupId
        ? order.indexOf(a.id) - order.indexOf(b.id)
        : 0,
    ),
  };
}

export const toBoardLayout = <T extends Item>(
  layout: SectionLayout<T>,
): BoardLayout => ({
  groupId: layout.groupId,
  subgroups: layout.subgroups.map((s) => ({
    id: s.id,
    invitationIds: s.items.map((i) => i.id),
  })),
  loose: layout.loose.map((i) => i.id),
});
