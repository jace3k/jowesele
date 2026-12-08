"use client";

import {
  AlertTriangle,
  Ban,
  Check,
  ChevronLeft,
  ChevronRight,
  Combine,
  Disc3,
  ExternalLink,
  EyeOff,
  MoreHorizontal,
  Pencil,
  Star,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import {
  deleteSongs,
  mergeDuplicatesOf,
  mergeSongs,
  setSongsDjStatus,
  setSongsStatus,
} from "@/app/admin/(panel)/muzyka/actions";
import { adminButton } from "@/components/admin/controls";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pl } from "@/content/pl";
import { formatDayMonth, formatTime } from "@/lib/dates";
import type { AdminSong } from "@/lib/music/queries";
import { DJ_STATUSES, type DjStatus } from "@/lib/validation/music";
import { SongDialog, type SongDraft } from "./song-dialog";

const t = pl.admin.music;
const item = "min-h-11 md:min-h-8";

type Confirm =
  | { kind: "delete"; ids: string[] }
  | { kind: "merge"; ids: string[]; title: string }
  | { kind: "mergeDup"; id: string; count: number; title: string }
  | null;

const djTone: Record<DjStatus, string> = {
  new: "",
  planned: "border-primary/50 text-primary",
  played: "border-success-border bg-success-soft text-success",
  rejected: "text-muted-foreground line-through",
};

const kindIcon = { request: null, must_play: Star, do_not_play: Ban } as const;

/** The song with the most votes (oldest on a tie) is the one a merge keeps. */
function keptOf(songs: AdminSong[]): AdminSong | undefined {
  return [...songs].sort(
    (a, b) => b.votes - a.votes || a.createdAt.localeCompare(b.createdAt),
  )[0];
}

function draftOf(s: AdminSong): SongDraft {
  return {
    id: s.id,
    kind: s.kind,
    title: s.title,
    artist: s.artist ?? "",
    link: s.link ?? "",
    dedication: s.dedication ?? "",
    requesterName: s.requesterName ?? "",
  };
}

export function AdminSongList({
  songs,
  page,
  pages,
  hrefFor,
  emptyText,
}: {
  songs: AdminSong[];
  page: number;
  pages: number;
  hrefFor: { prev: string | null; next: string | null };
  emptyText: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [editing, setEditing] = useState<SongDraft | null>(null);
  const [pending, start] = useTransition();

  const ids = useMemo(() => new Set(songs.map((s) => s.id)), [songs]);
  const chosen = [...selected].filter((id) => ids.has(id));

  const run = (
    fn: () => Promise<{ ok: boolean; count?: number }>,
    success?: string,
  ) =>
    start(async () => {
      const res = await fn();
      if (res.ok) {
        toast.success(
          success ?? (res.count !== undefined ? t.done(res.count) : t.saved),
        );
        setSelected(new Set());
        router.refresh();
      } else {
        toast.error(t.failed);
      }
    });

  const toggle = (id: string, on: boolean) =>
    setSelected((s) => {
      const next = new Set(s);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  if (songs.length === 0) {
    return (
      <p className="rounded-xl border border-dashed px-4 py-12 text-center text-muted-foreground">
        {emptyText}
      </p>
    );
  }

  const allOnPage = chosen.length === songs.length;

  return (
    <div className="space-y-4">
      <div
        className={cn(
          "sticky top-14 z-[5] -mx-1 flex min-h-14 flex-wrap items-center gap-2 rounded-lg px-1 py-2",
          chosen.length > 0 &&
            "border bg-background/95 px-3 shadow-sm backdrop-blur",
        )}
      >
        <label className="flex min-h-11 cursor-pointer items-center gap-3 pr-2 text-sm md:min-h-8">
          <Checkbox
            checked={
              allOnPage ? true : chosen.length > 0 ? "indeterminate" : false
            }
            onCheckedChange={(on) =>
              setSelected(on === true ? new Set(ids) : new Set())
            }
          />
          {chosen.length > 0 ? t.selected(chosen.length) : t.selectAll}
        </label>
        {chosen.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className={adminButton}
              disabled={pending}
              onClick={() => run(() => setSongsStatus(chosen, "approved"))}
            >
              <Check aria-hidden />
              {t.approve}
            </Button>
            <Button
              variant="outline"
              className={adminButton}
              disabled={pending}
              onClick={() => run(() => setSongsStatus(chosen, "hidden"))}
            >
              <EyeOff aria-hidden />
              {t.hide}
            </Button>
            <DjMenu
              disabled={pending}
              onPick={(s) => run(() => setSongsDjStatus(chosen, s))}
            />
            {chosen.length >= 2 && (
              <Button
                variant="outline"
                className={adminButton}
                disabled={pending}
                onClick={() =>
                  setConfirm({
                    kind: "merge",
                    ids: chosen,
                    title:
                      keptOf(songs.filter((s) => selected.has(s.id)))?.title ??
                      "",
                  })
                }
              >
                <Combine aria-hidden />
                {t.mergeSelected}
              </Button>
            )}
            <Button
              variant="destructive"
              className={adminButton}
              disabled={pending}
              onClick={() => setConfirm({ kind: "delete", ids: chosen })}
            >
              <Trash2 aria-hidden />
              {t.delete}
            </Button>
            <Button
              variant="ghost"
              className={adminButton}
              onClick={() => setSelected(new Set())}
            >
              {t.clearSelection}
            </Button>
          </div>
        )}
      </div>

      <ul className="divide-y rounded-xl border bg-card shadow-xs">
        {songs.map((s) => {
          const KindIcon = kindIcon[s.kind];
          return (
            <li
              key={s.id}
              className={cn(
                "flex gap-1 p-1 sm:gap-2",
                selected.has(s.id) && "bg-primary/5",
                s.status === "hidden" && "opacity-75",
              )}
            >
              <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
                <Checkbox
                  checked={selected.has(s.id)}
                  onCheckedChange={(on) => toggle(s.id, on === true)}
                  aria-label={t.select(s.title)}
                />
              </label>

              <div className="min-w-0 flex-1 space-y-1.5 py-2">
                <p className="font-semibold break-words">
                  {s.title}
                  {s.artist && (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      · {s.artist}
                    </span>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">
                  {s.invitationId && s.invitationName ? (
                    <Link
                      href={`/admin/zaproszenia/${s.invitationId}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {s.invitationName}
                    </Link>
                  ) : (
                    (s.requesterName ?? t.source[s.source])
                  )}
                  {s.invitationName &&
                    s.requesterName &&
                    ` (${s.requesterName})`}
                  {" · "}
                  {formatDayMonth(new Date(s.createdAt))},{" "}
                  {formatTime(new Date(s.createdAt))}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {s.kind !== "request" && (
                    <Badge
                      variant={
                        s.kind === "do_not_play" ? "destructive" : "default"
                      }
                    >
                      {KindIcon && <KindIcon aria-hidden />}
                      {t.kind[s.kind]}
                    </Badge>
                  )}
                  {s.status !== "approved" && (
                    <Badge
                      variant={s.status === "pending" ? "default" : "secondary"}
                    >
                      {t.statusLabel[s.status]}
                    </Badge>
                  )}
                  {s.djStatus !== "new" && (
                    <Badge variant="outline" className={djTone[s.djStatus]}>
                      <Disc3 aria-hidden />
                      {t.djStatusLabel[s.djStatus]}
                    </Badge>
                  )}
                  {s.flagged && (
                    <Badge variant="destructive">
                      <AlertTriangle aria-hidden />
                      {t.flagged}
                    </Badge>
                  )}
                  {s.duplicates > 1 && (
                    <Badge
                      variant="outline"
                      className="border-warning-border bg-warning-soft text-warning"
                    >
                      <Combine aria-hidden />
                      {t.duplicates(s.duplicates)}
                    </Badge>
                  )}
                </div>
                {s.dedication && (
                  <p className="rounded-md border-l-4 border-primary/60 bg-muted/60 px-3 py-1.5 text-sm break-words whitespace-pre-line">
                    <span className="sr-only">{t.dedication}: </span>
                    {s.dedication}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {s.status !== "approved" && (
                    <Button
                      size="sm"
                      className={adminButton}
                      disabled={pending}
                      onClick={() =>
                        run(() => setSongsStatus([s.id], "approved"))
                      }
                    >
                      <Check aria-hidden />
                      {s.status === "hidden" ? t.restore : t.approve}
                    </Button>
                  )}
                  {s.status === "pending" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className={adminButton}
                      disabled={pending}
                      onClick={() =>
                        run(() => setSongsStatus([s.id], "hidden"))
                      }
                    >
                      <EyeOff aria-hidden />
                      {t.hide}
                    </Button>
                  )}
                  <DjMenu
                    current={s.djStatus}
                    disabled={pending}
                    size="sm"
                    onPick={(d) => run(() => setSongsDjStatus([s.id], d))}
                  />
                  {s.link && s.linkPlatform && (
                    <Button
                      asChild
                      size="sm"
                      variant="ghost"
                      className={adminButton}
                    >
                      <a
                        href={s.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink aria-hidden />
                        {t.platform[s.linkPlatform]}
                      </a>
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end justify-between gap-1 py-1 pr-1">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11 md:size-8"
                      aria-label={`${t.actions}: ${s.title}`}
                    >
                      <MoreHorizontal aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      className={item}
                      onSelect={() => setEditing(draftOf(s))}
                    >
                      <Pencil aria-hidden />
                      {t.edit}
                    </DropdownMenuItem>
                    {s.status === "approved" && (
                      <DropdownMenuItem
                        className={item}
                        onSelect={() =>
                          run(() => setSongsStatus([s.id], "hidden"))
                        }
                      >
                        <EyeOff aria-hidden />
                        {t.hide}
                      </DropdownMenuItem>
                    )}
                    {s.duplicates > 1 && (
                      <DropdownMenuItem
                        className={item}
                        onSelect={() =>
                          setConfirm({
                            kind: "mergeDup",
                            id: s.id,
                            count: s.duplicates,
                            title: s.title,
                          })
                        }
                      >
                        <Combine aria-hidden />
                        {t.mergeDuplicates}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      className={item}
                      onSelect={() =>
                        setConfirm({ kind: "delete", ids: [s.id] })
                      }
                    >
                      <Trash2 aria-hidden />
                      {t.delete}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                {s.kind === "request" && (
                  <p
                    className="flex items-center gap-1 px-2 text-sm font-semibold tabular-nums"
                    aria-label={t.votes(s.votes)}
                  >
                    <ThumbsUp
                      aria-hidden
                      className="size-4 text-muted-foreground"
                    />
                    {s.votes}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-2">
          <PageLink href={hrefFor.prev} label={t.prev}>
            <ChevronLeft aria-hidden />
          </PageLink>
          <span className="text-sm text-muted-foreground tabular-nums">
            {t.page(page, pages)}
          </span>
          <PageLink href={hrefFor.next} label={t.next}>
            <ChevronRight aria-hidden />
          </PageLink>
        </nav>
      )}

      <AlertDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.kind === "delete"
                ? t.deleteTitle(confirm.ids.length)
                : confirm?.kind === "merge"
                  ? t.mergeTitle(confirm.ids.length)
                  : confirm?.kind === "mergeDup"
                    ? t.mergeTitle(confirm.count)
                    : ""}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.kind === "delete"
                ? t.deleteBody
                : confirm
                  ? t.mergeBody(confirm.title)
                  : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={adminButton}>
              {t.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              className={cn(
                adminButton,
                confirm?.kind === "delete" &&
                  "bg-destructive text-white hover:bg-destructive/90",
              )}
              onClick={() => {
                const c = confirm;
                if (!c) return;
                if (c.kind === "delete") run(() => deleteSongs(c.ids));
                else if (c.kind === "merge")
                  run(() => mergeSongs(c.ids), t.merged);
                else run(() => mergeDuplicatesOf(c.id), t.merged);
              }}
            >
              {confirm?.kind === "delete" ? t.delete : t.mergeConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SongDialog draft={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function DjMenu({
  current,
  disabled,
  size,
  onPick,
}: {
  current?: DjStatus;
  disabled?: boolean;
  size?: "sm";
  onPick: (s: DjStatus) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size={size}
          className={adminButton}
          disabled={disabled}
        >
          <Disc3 aria-hidden />
          {current ? t.djStatusLabel[current] : t.setDj}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>{t.setDj}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={current ?? ""}
          onValueChange={(v) => onPick(v as DjStatus)}
        >
          {DJ_STATUSES.map((s) => (
            <DropdownMenuRadioItem key={s} value={s} className={item}>
              {t.djStatusLabel[s]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PageLink({
  href,
  label,
  children,
}: {
  href: string | null;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Button
      asChild={!!href}
      variant="outline"
      className={adminButton}
      disabled={!href}
    >
      {href ? (
        <Link href={href} aria-label={label}>
          {children}
        </Link>
      ) : (
        <span aria-label={label}>{children}</span>
      )}
    </Button>
  );
}
