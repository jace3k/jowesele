"use client";

import {
  ArrowDown,
  ArrowUp,
  CircleCheck,
  CircleDashed,
  CircleX,
  FolderInput,
  FolderPlus,
  GripVertical,
  MoreHorizontal,
  Palette,
  Pencil,
  Plus,
  Trash2,
  Ungroup,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  arrangeGroup,
  createSubgroup,
  deleteInvitationGroup,
  dissolveSubgroup,
  moveInvitationGroup,
  setInvitationsGroup,
  setInvitationsSubgroup,
  setSubgroupColor,
} from "@/app/admin/(panel)/zaproszenia/group-actions";
import { adminButton, adminIconButton } from "@/components/admin/controls";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "cn";
import { pl } from "@/content/pl";
import type {
  GuestStatus,
  InvitationGroup,
  InvitationStatus,
  InvitationSubgroup,
} from "@/lib/admin/invitations";
import type { GroupColor } from "@/lib/validation/invitation-group";
import {
  applyLayout,
  type BoardState,
  dropBefore,
  placeSubgroup,
  placeTile,
  type SectionLayout,
  sectionLayout,
  stepBefore,
  toBoardLayout,
} from "./board-layout";
import { GroupDialog } from "./group-dialog";
import { GroupDot, groupColorStyles } from "./group-colors";
import { ConfirmDialog } from "./invitation-dialogs";
import {
  InvitationRowActions,
  type TileActions,
} from "./invitation-row-actions";
import { InvitationStatusBadge } from "./status-badge";
import {
  SubgroupColorItems,
  SubgroupItems,
  type SubgroupOption,
} from "./subgroup-menu";

const t = pl.admin.invitations;
const g = t.groups;

/** What one tile needs (kept small: this crosses to the client). */
export type BoardInvitation = {
  id: string;
  displayName: string;
  token: string;
  link: string;
  groupId: string | null;
  subgroupId: string | null;
  status: InvitationStatus;
  responded: boolean;
  guestCount: number;
  maxGuests: number;
  attending: number;
  declined: number;
  pending: number;
  guests: { name: string; status: GuestStatus }[];
};

type DialogState =
  | { kind: "new"; assign?: string[] }
  | { kind: "edit"; group: InvitationGroup }
  | { kind: "delete"; group: InvitationGroup; count: number }
  | null;

const guestIcon = {
  attending: { Icon: CircleCheck, className: "text-success" },
  declined: { Icon: CircleX, className: "text-destructive" },
  pending: { Icon: CircleDashed, className: "text-muted-foreground" },
} as const;

/**
 * Invitations as tiles, one section per group in the couple's order, then the
 * ungrouped ones. Tiles can be ticked and moved to a group in bulk, gathered
 * into colour subgroups inside a group, and put in the couple's own order.
 */
export function GroupBoard({
  groups,
  subgroups: savedSubgroups,
  invitations: savedInvitations,
  groupSizes,
  showEmptyGroups,
}: {
  groups: InvitationGroup[];
  subgroups: InvitationSubgroup[];
  invitations: BoardInvitation[];
  /** Invitations per group id, unfiltered (for the delete warning). */
  groupSizes: Record<string, number>;
  /**
   * Off while filtering, so empty sections don't crowd the results. Tiles
   * can't be reordered then either: the hidden ones have places too.
   */
  showEmptyGroups: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [dialog, setDialog] = useState<DialogState>(null);
  const [pending, startTransition] = useTransition();
  // A new order shows at once; the saved one takes over when it arrives.
  const [{ invitations, subgroups }, showLayout] = useOptimistic<
    BoardState<BoardInvitation>,
    SectionLayout<BoardInvitation>
  >({ invitations: savedInvitations, subgroups: savedSubgroups }, applyLayout);

  const known = new Set(groups.map((x) => x.id));
  const sections = groups
    .map((group) => ({
      group,
      items: invitations.filter((i) => i.groupId === group.id),
    }))
    .filter((s) => showEmptyGroups || s.items.length > 0);
  const ungrouped = invitations.filter(
    (i) => !i.groupId || !known.has(i.groupId),
  );

  // Ids that left the list (filter, delete) drop out of the selection.
  const visible = useMemo(
    () => new Set(invitations.map((i) => i.id)),
    [invitations],
  );
  const picked = [...selected].filter((id) => visible.has(id));

  const toggle = (ids: string[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  const move = (ids: string[], groupId: string | null, name: string) =>
    new Promise<void>((resolve) =>
      startTransition(async () => {
        let ok = false;
        try {
          ok = (await setInvitationsGroup(ids, groupId)).ok;
        } catch {
          ok = false;
        }
        if (ok) {
          toast.success(g.moved(ids.length, name));
          setSelected(new Set());
          router.refresh();
        } else {
          toast.error(g.moveFailed);
        }
        resolve();
      }),
    );

  const reorder = (id: string, by: -1 | 1) =>
    startTransition(async () => {
      const res = await moveInvitationGroup(id, by);
      if (res.ok) router.refresh();
      else toast.error(t.actionFailed);
    });

  const run = (
    action: () => Promise<{ ok: boolean }>,
    { before, after }: { before?: () => void; after?: () => void } = {},
  ) =>
    startTransition(async () => {
      before?.();
      let ok = false;
      try {
        ok = (await action()).ok;
      } catch {
        ok = false;
      }
      if (ok) after?.();
      else {
        toast.error(g.moveFailed);
        router.refresh();
      }
    });

  const board: BoardActions = {
    arrange: showEmptyGroups
      ? (layout) =>
          run(() => arrangeGroup(toBoardLayout(layout)), {
            before: () => showLayout(layout),
          })
      : null,
    createSubgroup: (ids, color) =>
      run(() => createSubgroup(ids, color), {
        after: () => setSelected(new Set()),
      }),
    setSubgroup: (ids, id) =>
      run(() => setInvitationsSubgroup(ids, id), {
        after: () => setSelected(new Set()),
      }),
    setColor: (id, color) => run(() => setSubgroupColor(id, color)),
    dissolve: (id) => run(() => dissolveSubgroup(id)),
  };

  // Subgroups can be made only from tiles of a single group.
  const pickedGroups = new Set(
    invitations.filter((i) => selected.has(i.id)).map((i) => i.groupId),
  );
  const pickedGroup = pickedGroups.size === 1 ? [...pickedGroups][0] : null;
  const pickedOptions = pickedGroup
    ? subgroupOptions(
        sectionLayout(
          pickedGroup,
          invitations.filter((i) => i.groupId === pickedGroup),
          subgroups,
        ),
      )
    : [];

  const usedColors = groups.map((x) => x.color);

  return (
    <div className="flex flex-col gap-5" aria-busy={pending}>
      {groups.length === 0 && (
        <div className="flex flex-col gap-4 rounded-2xl border border-dashed p-5 sm:flex-row sm:items-center">
          <IconTile variant="soft" size="lg" className="text-primary">
            <FolderPlus aria-hidden />
          </IconTile>
          <div className="grid flex-1 gap-1">
            <p className="text-lg font-medium">{g.introTitle}</p>
            <p className="max-w-prose text-sm text-muted-foreground">
              {g.introBody}
            </p>
          </div>
          <Button
            className={adminButton}
            onClick={() => setDialog({ kind: "new" })}
          >
            <Plus aria-hidden />
            {g.add}
          </Button>
        </div>
      )}

      {sections.map(({ group, items }, index) => (
        <Section
          key={group.id}
          title={group.name}
          dot={<GroupDot color={group.color} className="size-3" />}
          layout={sectionLayout(group.id, items, subgroups)}
          board={board}
          selected={selected}
          onToggle={toggle}
          groups={groups}
          menu={
            <GroupMenu
              name={group.name}
              first={index === 0}
              last={index === sections.length - 1}
              onEdit={() => setDialog({ kind: "edit", group })}
              onMove={(by) => reorder(group.id, by)}
              onDelete={() =>
                setDialog({
                  kind: "delete",
                  group,
                  count: groupSizes[group.id] ?? 0,
                })
              }
              canReorder={showEmptyGroups}
            />
          }
        />
      ))}

      {ungrouped.length > 0 && (
        <Section
          title={t.noGroup}
          hint={groups.length > 0 ? g.ungroupedHint : undefined}
          dot={
            <span
              aria-hidden
              className="size-3 shrink-0 rounded-full border-2 border-muted-foreground"
            />
          }
          layout={sectionLayout(null, ungrouped, subgroups)}
          board={board}
          selected={selected}
          onToggle={toggle}
          groups={groups}
          muted
        />
      )}

      {groups.length > 0 && (
        <Button
          variant="outline"
          className={cn(adminButton, "self-start border-dashed")}
          onClick={() => setDialog({ kind: "new" })}
        >
          <Plus aria-hidden />
          {g.add}
        </Button>
      )}

      {picked.length > 0 && (
        <div className="pointer-events-none sticky bottom-4 z-30 flex justify-center">
          <div
            role="region"
            aria-label={g.selected(picked.length)}
            className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border bg-popover py-2 pr-2 pl-4 text-popover-foreground shadow-lg"
          >
            <p aria-live="polite" className="text-sm font-medium tabular-nums">
              {g.selected(picked.length)}
            </p>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className={adminButton} disabled={pending}>
                  <FolderInput aria-hidden />
                  {g.moveTo}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="center"
                side="top"
                className="min-w-56"
              >
                {groups.map((x) => (
                  <DropdownMenuItem
                    key={x.id}
                    className="min-h-11 md:min-h-8"
                    onSelect={() => void move(picked, x.id, x.name)}
                  >
                    <GroupDot color={x.color} />
                    {x.name}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem
                  className="min-h-11 md:min-h-8"
                  onSelect={() => void move(picked, null, t.noGroup)}
                >
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full border-2 border-muted-foreground"
                  />
                  {t.noGroup}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="min-h-11 md:min-h-8"
                  onSelect={() => setDialog({ kind: "new", assign: picked })}
                >
                  <Plus aria-hidden />
                  {g.newAndMove}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {groups.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className={adminButton}
                    disabled={pending}
                  >
                    <Palette aria-hidden />
                    {g.subgroup}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="center"
                  side="top"
                  className="min-w-56"
                >
                  {pickedGroup ? (
                    <SubgroupItems
                      options={pickedOptions}
                      onPick={(id) => board.setSubgroup(picked, id)}
                      onCreate={(color) => board.createSubgroup(picked, color)}
                    />
                  ) : (
                    <p className="max-w-56 px-2 py-1.5 text-sm text-muted-foreground">
                      {g.subgroupOneGroup}
                    </p>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button
              variant="ghost"
              size="icon"
              className={adminIconButton}
              aria-label={g.clearSelection}
              title={g.clearSelection}
              onClick={() => setSelected(new Set())}
            >
              <X aria-hidden />
            </Button>
          </div>
        </div>
      )}

      {(dialog?.kind === "new" || dialog?.kind === "edit") && (
        <GroupDialog
          group={dialog.kind === "edit" ? dialog.group : null}
          usedColors={usedColors}
          onClose={() => setDialog(null)}
          onSaved={async (id, name) => {
            if (dialog.kind === "new" && dialog.assign?.length) {
              await move(dialog.assign, id, name);
            } else {
              toast.success(pl.admin.autosave.saved);
              router.refresh();
            }
          }}
        />
      )}
      <ConfirmDialog
        open={dialog?.kind === "delete"}
        onOpenChange={(open) => !open && setDialog(null)}
        title={g.deleteTitle}
        body={
          dialog?.kind === "delete"
            ? g.deleteBody(dialog.group.name, dialog.count)
            : ""
        }
        confirm={g.deleteConfirm}
        onConfirm={async () => {
          if (dialog?.kind !== "delete") return false;
          const res = await deleteInvitationGroup(dialog.group.id);
          if (res.ok) router.refresh();
          return res.ok;
        }}
      />
    </div>
  );
}

type BoardActions = {
  /** Null while the list is filtered. */
  arrange: ((layout: SectionLayout<BoardInvitation>) => void) | null;
  createSubgroup: (ids: string[], color: GroupColor) => void;
  setSubgroup: (ids: string[], id: string | null) => void;
  setColor: (id: string, color: GroupColor) => void;
  dissolve: (id: string) => void;
};

const subgroupName = (items: BoardInvitation[]) =>
  items.length > 1
    ? g.subgroupMoreNames(items[0]!.displayName, items.length - 1)
    : (items[0]?.displayName ?? "");

const subgroupOptions = (
  layout: SectionLayout<BoardInvitation>,
): SubgroupOption[] =>
  layout.subgroups.map((s) => ({
    id: s.id,
    color: s.color,
    label: subgroupName(s.items),
  }));

/** What is being dragged, and where it would land. */
type Drag = { kind: "tile" | "subgroup"; id: string };
type Over =
  | { kind: "tile"; id: string; after: boolean; stacked: boolean }
  | { kind: "subgroup"; id: string; after: boolean }
  | { kind: "bucket"; id: string | null };

function Section({
  title,
  hint,
  dot,
  layout,
  board,
  selected,
  onToggle,
  groups,
  menu,
  muted = false,
}: {
  title: string;
  hint?: string;
  dot: React.ReactNode;
  layout: SectionLayout<BoardInvitation>;
  board: BoardActions;
  selected: Set<string>;
  onToggle: (ids: string[], on: boolean) => void;
  groups: InvitationGroup[];
  menu?: React.ReactNode;
  muted?: boolean;
}) {
  const hid = useId();
  const items = [...layout.subgroups.flatMap((s) => s.items), ...layout.loose];
  // Dragging stays inside the section: other sections ignore it.
  const [drag, setDrag] = useState<Drag | null>(null);
  const [over, setOver] = useState<Over | null>(null);
  const { arrange } = board;
  const options = subgroupOptions(layout);

  const startDrag = (e: React.DragEvent, next: Drag) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", "");
    // Chrome cancels a drag when the page changes during dragstart.
    setTimeout(() => setDrag(next));
  };
  const endDrag = () => {
    setDrag(null);
    setOver(null);
  };
  const aim = (e: React.DragEvent, next: Over | null) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "move";
    if (JSON.stringify(next) !== JSON.stringify(over)) setOver(next);
  };
  const bucketItems = (id: string | null) =>
    id
      ? (layout.subgroups.find((s) => s.id === id)?.items ?? [])
      : layout.loose;
  const drop = (e: React.DragEvent) => {
    if (!drag) return;
    e.preventDefault();
    endDrag();
    if (!arrange || !over) return;
    if (drag.kind === "subgroup") {
      if (over.kind !== "subgroup") return;
      arrange(
        placeSubgroup(
          layout,
          drag.id,
          dropBefore(layout.subgroups, drag.id, over.id, over.after),
        ),
      );
    } else if (over.kind === "bucket") {
      arrange(placeTile(layout, drag.id, over.id, null));
    } else if (over.kind === "tile") {
      const bucket = items.find((i) => i.id === over.id)?.subgroupId ?? null;
      arrange(
        placeTile(
          layout,
          drag.id,
          bucket,
          dropBefore(bucketItems(bucket), drag.id, over.id, over.after),
        ),
      );
    }
  };

  const tiles = (bucket: string | null) => {
    const list = bucketItems(bucket);
    return (
      <ul
        className={cn(
          "grid gap-3 rounded-xl sm:grid-cols-2 lg:grid-cols-3",
          over?.kind === "bucket" &&
            over.id === bucket &&
            "ring-2 ring-primary ring-offset-4 ring-offset-transparent",
        )}
      >
        {list.map((inv, i) => (
          <Tile
            key={inv.id}
            inv={inv}
            groups={groups}
            selected={selected.has(inv.id)}
            onToggle={(on) => onToggle([inv.id], on)}
            dragged={drag?.id === inv.id}
            over={over?.kind === "tile" && over.id === inv.id ? over : null}
            onDragStart={
              arrange && ((e) => startDrag(e, { kind: "tile", id: inv.id }))
            }
            onDragEnd={endDrag}
            onDragOver={(e) => {
              if (drag?.kind !== "tile") return;
              if (drag.id === inv.id) return aim(e, null);
              const box = e.currentTarget.getBoundingClientRect();
              // One column (phones): above or below instead of left or right.
              const stacked =
                box.width > e.currentTarget.parentElement!.clientWidth * 0.6;
              aim(e, {
                kind: "tile",
                id: inv.id,
                stacked,
                after: stacked
                  ? e.clientY > box.top + box.height / 2
                  : e.clientX > box.left + box.width / 2,
              });
            }}
            actions={{
              subgroup: layout.groupId
                ? {
                    options,
                    current: bucket,
                    onPick: (id) => board.setSubgroup([inv.id], id),
                    onCreate: (color) => board.createSubgroup([inv.id], color),
                  }
                : null,
              order: arrange && {
                first: i === 0,
                last: i === list.length - 1,
                onMove: (by) =>
                  arrange(
                    placeTile(
                      layout,
                      inv.id,
                      bucket,
                      stepBefore(list, inv.id, by),
                    ),
                  ),
              },
            }}
          />
        ))}
      </ul>
    );
  };
  const ids = items.map((i) => i.id);
  const chosen = ids.filter((id) => selected.has(id)).length;
  const sum = (f: (i: BoardInvitation) => number) =>
    items.reduce((n, i) => n + f(i), 0);
  const guests = sum((i) => i.guestCount);
  const attending = sum((i) => i.attending);
  const declined = sum((i) => i.declined);
  const waiting = sum((i) => i.pending);
  const pct = (n: number) => (guests ? (n / guests) * 100 : 0);

  return (
    <section
      aria-labelledby={hid}
      className={cn(
        "overflow-hidden rounded-2xl border",
        muted ? "border-dashed bg-transparent" : "bg-muted/40",
      )}
    >
      <div className="flex flex-col gap-3 p-3 md:p-4">
        <header className="flex items-start gap-1">
          {items.length === 0 && (
            <span aria-hidden className="size-11 shrink-0 md:size-9" />
          )}
          {items.length > 0 && (
            <label className="-mt-0.5 grid size-11 shrink-0 cursor-pointer place-items-center md:size-9">
              <Checkbox
                aria-label={g.selectSection(title)}
                checked={
                  chosen === 0
                    ? false
                    : chosen === ids.length
                      ? true
                      : "indeterminate"
                }
                onCheckedChange={(v) => onToggle(ids, v === true)}
              />
            </label>
          )}
          <div className="grid min-w-0 flex-1 gap-0.5 pt-1 md:pt-0.5">
            <div className="flex min-w-0 items-center gap-2">
              {dot}
              <h2
                id={hid}
                className="truncate font-display text-2xl leading-tight font-semibold"
              >
                {title}
              </h2>
            </div>
            <p className="text-sm text-muted-foreground">
              {items.length > 0 ? g.summary(items.length, guests) : g.empty}
              {hint && items.length > 0 && <> · {hint}</>}
            </p>
          </div>
          {menu}
        </header>

        {items.length > 0 ? (
          <div className="grid gap-1.5">
            <div
              aria-hidden
              className="flex h-1.5 overflow-hidden rounded-full bg-border"
            >
              <span
                className="bg-success"
                style={{ width: `${pct(attending)}%` }}
              />
              <span
                className="bg-destructive"
                style={{ width: `${pct(declined)}%` }}
              />
            </div>
            <p className="sr-only">
              {g.progress(attending, declined, waiting)}
            </p>
            <ul
              aria-hidden
              className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"
            >
              <li className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-success" />
                {g.legendAttending(attending)}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-destructive" />
                {g.legendDeclined(declined)}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-border ring-1 ring-muted-foreground/40" />
                {g.legendPending(waiting)}
              </li>
            </ul>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed bg-card/60 px-4 py-6 text-center text-sm text-muted-foreground">
            {g.emptyHint}
          </p>
        )}
      </div>
      {items.length > 0 && (
        <div
          className="flex flex-col gap-1"
          onDrop={drop}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null))
              setOver(null);
          }}
        >
          {layout.subgroups.map((s, i) => (
            <Subgroup
              key={s.id}
              color={s.color}
              items={s.items}
              dragged={drag?.id === s.id}
              over={over?.kind === "subgroup" && over.id === s.id ? over : null}
              onDragStart={
                arrange && ((e) => startDrag(e, { kind: "subgroup", id: s.id }))
              }
              onDragEnd={endDrag}
              onDragOver={(e) => {
                if (!drag) return;
                if (drag.kind === "tile")
                  return aim(e, { kind: "bucket", id: s.id });
                if (drag.id === s.id) return aim(e, null);
                const box = e.currentTarget.getBoundingClientRect();
                aim(e, {
                  kind: "subgroup",
                  id: s.id,
                  after: e.clientY > box.top + box.height / 2,
                });
              }}
              first={i === 0}
              last={i === layout.subgroups.length - 1}
              onMove={
                arrange &&
                ((by) =>
                  arrange(
                    placeSubgroup(
                      layout,
                      s.id,
                      stepBefore(layout.subgroups, s.id, by),
                    ),
                  ))
              }
              onColor={(color) => board.setColor(s.id, color)}
              onDissolve={() => board.dissolve(s.id)}
            >
              {tiles(s.id)}
            </Subgroup>
          ))}
          <div
            className={cn(
              // Nothing to show: no empty strip under the last subgroup.
              (layout.loose.length > 0 || drag?.kind === "tile") &&
                "p-3 md:p-4",
              layout.subgroups.length === 0 && "pt-0 md:pt-0",
            )}
            onDragOver={(e) => {
              if (drag?.kind === "tile") aim(e, { kind: "bucket", id: null });
            }}
          >
            {layout.loose.length > 0
              ? tiles(null)
              : drag?.kind === "tile" && (
                  <p
                    className={cn(
                      "rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground",
                      over?.kind === "bucket" &&
                        over.id === null &&
                        "border-primary bg-primary/5",
                    )}
                  >
                    {g.subgroupDropOut}
                  </p>
                )}
          </div>
        </div>
      )}
    </section>
  );
}

/** A full-width colour band of tiles, showing how many have answered. */
function Subgroup({
  color,
  items,
  dragged,
  over,
  onDragStart,
  onDragEnd,
  onDragOver,
  first,
  last,
  onMove,
  onColor,
  onDissolve,
  children,
}: {
  color: GroupColor;
  items: BoardInvitation[];
  dragged: boolean;
  over: { after: boolean } | null;
  onDragStart: ((e: React.DragEvent) => void) | null;
  onDragEnd: () => void;
  onDragOver: (e: React.DragEvent<HTMLElement>) => void;
  first: boolean;
  last: boolean;
  onMove: ((by: -1 | 1) => void) | null;
  onColor: (color: GroupColor) => void;
  onDissolve: () => void;
  children: React.ReactNode;
}) {
  const name = subgroupName(items);
  const responded = items.filter((i) => i.responded).length;
  const complete = responded === items.length;
  return (
    <div
      role="group"
      aria-label={g.subgroupLabel(g.colors[color], name)}
      onDragOver={onDragOver}
      className={cn(
        "relative p-3 pt-1 transition-opacity md:p-4 md:pt-1.5",
        groupColorStyles[color].band,
        dragged && "opacity-40",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 left-0 w-1",
          groupColorStyles[color].dot,
        )}
      />
      {over && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-0 z-20 h-1 bg-primary",
            over.after ? "bottom-0" : "top-0",
          )}
        />
      )}
      <div className="mb-1 flex items-center gap-1">
        {onDragStart && (
          <span
            aria-hidden
            draggable
            title={g.subgroupDrag}
            onDragStart={(e) => {
              const box = e.currentTarget.closest('[role="group"]');
              if (box) e.dataTransfer.setDragImage(box, 16, 16);
              onDragStart(e);
            }}
            onDragEnd={onDragEnd}
            className="-ml-2 grid size-9 cursor-grab place-items-center text-muted-foreground active:cursor-grabbing pointer-coarse:hidden"
          >
            <GripVertical className="size-4" />
          </span>
        )}
        <p className="inline-flex flex-1 items-center gap-1.5 text-sm tabular-nums">
          {complete ? (
            <CircleCheck aria-hidden className="size-4 text-success" />
          ) : (
            <CircleDashed
              aria-hidden
              className="size-4 text-muted-foreground"
            />
          )}
          {g.subgroupResponded(responded, items.length)}
        </p>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={adminIconButton}
              aria-label={g.subgroupMenu(name)}
            >
              <MoreHorizontal aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52">
            <SubgroupColorItems
              label={g.subgroupColor}
              value={color}
              onPick={onColor}
            />
            <DropdownMenuSeparator />
            {onMove && (
              <>
                <DropdownMenuItem
                  className="min-h-11 md:min-h-8"
                  disabled={first}
                  onSelect={() => onMove(-1)}
                >
                  <ArrowUp aria-hidden />
                  {g.moveUp}
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="min-h-11 md:min-h-8"
                  disabled={last}
                  onSelect={() => onMove(1)}
                >
                  <ArrowDown aria-hidden />
                  {g.moveDown}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem
              className="min-h-11 md:min-h-8"
              onSelect={onDissolve}
            >
              <Ungroup aria-hidden />
              {g.subgroupDissolve}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {children}
    </div>
  );
}

function Tile({
  inv,
  groups,
  selected,
  onToggle,
  dragged,
  over,
  onDragStart,
  onDragEnd,
  onDragOver,
  actions,
}: {
  inv: BoardInvitation;
  groups: InvitationGroup[];
  selected: boolean;
  onToggle: (on: boolean) => void;
  dragged: boolean;
  over: { after: boolean; stacked: boolean } | null;
  onDragStart: ((e: React.DragEvent) => void) | null;
  onDragEnd: () => void;
  onDragOver: (e: React.DragEvent<HTMLElement>) => void;
  actions: TileActions;
}) {
  return (
    <li
      data-selected={selected || undefined}
      draggable={onDragStart !== null}
      onDragStart={onDragStart ?? undefined}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      className={cn(
        "relative flex flex-col gap-2.5 rounded-xl border bg-card py-2 pr-2 pl-1 shadow-xs transition-colors hover:border-foreground/25 data-selected:border-primary data-selected:ring-1 data-selected:ring-primary",
        dragged && "opacity-40",
      )}
    >
      {over && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute z-20 rounded-full bg-primary",
            over.stacked ? "inset-x-0 h-1" : "inset-y-0 w-1",
            over.stacked
              ? over.after
                ? "-bottom-2"
                : "-top-2"
              : over.after
                ? "-right-2"
                : "-left-2",
          )}
        />
      )}
      <div className="flex items-start">
        <label className="relative z-10 grid size-11 shrink-0 cursor-pointer place-items-center md:size-9">
          <Checkbox
            aria-label={g.selectInvitation(inv.displayName)}
            checked={selected}
            onCheckedChange={(v) => onToggle(v === true)}
          />
        </label>
        <div className="min-w-0 flex-1 pt-2.5 md:pt-1.5">
          <Link
            href={`/admin/zaproszenia/${inv.id}`}
            draggable={false}
            className="leading-snug font-medium underline-offset-4 outline-none after:absolute after:inset-0 after:rounded-xl hover:underline focus-visible:underline focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {inv.displayName}
          </Link>
        </div>
        <div className="relative z-10">
          <InvitationRowActions
            id={inv.id}
            displayName={inv.displayName}
            token={inv.token}
            link={inv.link}
            groups={groups}
            groupId={inv.groupId}
            tile={actions}
          />
        </div>
      </div>

      <ul className="flex flex-wrap gap-1 pl-10 md:pl-8">
        {inv.guests.map((guest, i) => {
          const { Icon, className } = guestIcon[guest.status];
          return (
            <li
              key={i}
              className="inline-flex max-w-full items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-xs"
            >
              {inv.responded && (
                <>
                  <Icon
                    aria-hidden
                    className={cn("size-3 shrink-0", className)}
                  />
                  <span className="sr-only">
                    {t.guestStatus[guest.status]}:
                  </span>
                </>
              )}
              <span className="truncate">{guest.name}</span>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex items-center justify-between gap-2 pl-10 md:pl-8">
        <InvitationStatusBadge status={inv.status} />
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
          <Users aria-hidden className="size-3.5" />
          {inv.responded
            ? t.attendingOf(inv.attending, inv.guestCount)
            : `${inv.guestCount}/${inv.maxGuests}`}
        </span>
      </div>
    </li>
  );
}

function GroupMenu({
  name,
  first,
  last,
  canReorder,
  onEdit,
  onMove,
  onDelete,
}: {
  name: string;
  first: boolean;
  last: boolean;
  canReorder: boolean;
  onEdit: () => void;
  onMove: (by: -1 | 1) => void;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={adminIconButton}
          aria-label={g.menu(name)}
        >
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuItem className="min-h-11 md:min-h-8" onSelect={onEdit}>
          <Pencil aria-hidden />
          {g.edit}
        </DropdownMenuItem>
        {canReorder && (
          <>
            <DropdownMenuItem
              className="min-h-11 md:min-h-8"
              disabled={first}
              onSelect={() => onMove(-1)}
            >
              <ArrowUp aria-hidden />
              {g.moveUp}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="min-h-11 md:min-h-8"
              disabled={last}
              onSelect={() => onMove(1)}
            >
              <ArrowDown aria-hidden />
              {g.moveDown}
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          className="min-h-11 md:min-h-8"
          onSelect={onDelete}
        >
          <Trash2 aria-hidden />
          {g.delete}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
