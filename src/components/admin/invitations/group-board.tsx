"use client";

import {
  ArrowDown,
  ArrowUp,
  CircleCheck,
  CircleDashed,
  CircleX,
  FolderInput,
  FolderPlus,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  deleteInvitationGroup,
  moveInvitationGroup,
  setInvitationsGroup,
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
} from "@/lib/admin/invitations";
import { GroupDialog } from "./group-dialog";
import { GroupDot } from "./group-colors";
import { ConfirmDialog } from "./invitation-dialogs";
import { InvitationRowActions } from "./invitation-row-actions";
import { InvitationStatusBadge } from "./status-badge";

const t = pl.admin.invitations;
const g = t.groups;

/** What one tile needs (kept small: this crosses to the client). */
export type BoardInvitation = {
  id: string;
  displayName: string;
  token: string;
  link: string;
  groupId: string | null;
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
 * ungrouped ones. Tiles can be ticked and moved to a group in bulk.
 */
export function GroupBoard({
  groups,
  invitations,
  groupSizes,
  showEmptyGroups,
}: {
  groups: InvitationGroup[];
  invitations: BoardInvitation[];
  /** Invitations per group id, unfiltered (for the delete warning). */
  groupSizes: Record<string, number>;
  /** Off while filtering, so empty sections don't crowd the results. */
  showEmptyGroups: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [dialog, setDialog] = useState<DialogState>(null);
  const [pending, startTransition] = useTransition();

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
          items={items}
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
          items={ungrouped}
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

function Section({
  title,
  hint,
  dot,
  items,
  selected,
  onToggle,
  groups,
  menu,
  muted = false,
}: {
  title: string;
  hint?: string;
  dot: React.ReactNode;
  items: BoardInvitation[];
  selected: Set<string>;
  onToggle: (ids: string[], on: boolean) => void;
  groups: InvitationGroup[];
  menu?: React.ReactNode;
  muted?: boolean;
}) {
  const hid = useId();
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
        "flex flex-col gap-3 rounded-2xl border p-3 md:p-4",
        muted ? "border-dashed bg-transparent" : "bg-muted/40",
      )}
    >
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
        <>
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
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((inv) => (
              <Tile
                key={inv.id}
                inv={inv}
                groups={groups}
                selected={selected.has(inv.id)}
                onToggle={(on) => onToggle([inv.id], on)}
              />
            ))}
          </ul>
        </>
      ) : (
        <p className="rounded-xl border border-dashed bg-card/60 px-4 py-6 text-center text-sm text-muted-foreground">
          {g.emptyHint}
        </p>
      )}
    </section>
  );
}

function Tile({
  inv,
  groups,
  selected,
  onToggle,
}: {
  inv: BoardInvitation;
  groups: InvitationGroup[];
  selected: boolean;
  onToggle: (on: boolean) => void;
}) {
  return (
    <li
      data-selected={selected || undefined}
      className="relative flex flex-col gap-2.5 rounded-xl border bg-card py-2 pr-2 pl-1 shadow-xs transition-colors hover:border-foreground/25 data-selected:border-primary data-selected:ring-1 data-selected:ring-primary"
    >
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
