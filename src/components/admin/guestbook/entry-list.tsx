"use client";

import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Heart,
  Hourglass,
  MessageSquareReply,
  MoreHorizontal,
  Pin,
  PinOff,
  Trash2,
  Unlock,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import {
  deleteEntries,
  saveReply,
  setEntriesStatus,
  setPinned,
  unsealEntry,
} from "@/app/admin/(panel)/ksiega-gosci/actions";
import { adminButton } from "@/components/admin/controls";
import { SignatureView } from "@/components/guestbook/signature";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { pl } from "@/content/pl";
import { formatDayMonth, formatIsoDay, formatTime } from "@/lib/dates";
import type { AdminEntry } from "@/lib/guestbook/queries";
import { REPLY_MAX } from "@/lib/validation/guestbook";

const t = pl.admin.guestbook;
const item = "min-h-11 md:min-h-8";

type Confirm =
  { kind: "delete"; ids: string[] } | { kind: "unseal"; id: string } | null;

export function EntryList({
  entries,
  page,
  pages,
  hrefFor,
  emptyText,
}: {
  entries: AdminEntry[];
  page: number;
  pages: number;
  /** Hrefs of the previous/next pages of the current view. */
  hrefFor: { prev: string | null; next: string | null };
  emptyText: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [replying, setReplying] = useState<AdminEntry | null>(null);
  const [pending, start] = useTransition();

  const ids = useMemo(() => new Set(entries.map((e) => e.id)), [entries]);
  const chosen = [...selected].filter((id) => ids.has(id));

  const run = (
    fn: () => Promise<{ ok: boolean; count?: number }>,
    after?: () => void,
  ) =>
    start(async () => {
      const res = await fn();
      if (res.ok) {
        if (res.count !== undefined) toast.success(t.done(res.count));
        after?.();
        router.refresh();
      } else {
        toast.error(t.failed);
      }
    });

  const setStatus = (list: string[], status: "approved" | "hidden") =>
    run(
      () => setEntriesStatus(list, status),
      () => setSelected(new Set()),
    );

  const toggle = (id: string, on: boolean) =>
    setSelected((s) => {
      const next = new Set(s);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  if (entries.length === 0) {
    return (
      <p className="rounded-xl border border-dashed px-4 py-12 text-center text-muted-foreground">
        {emptyText}
      </p>
    );
  }

  const allOnPage = chosen.length === entries.length;

  return (
    <div className="space-y-4">
      <div
        className={cn(
          "sticky top-14 z-20 -mx-1 flex min-h-14 flex-wrap items-center gap-2 rounded-lg px-1 py-2",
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
              onClick={() => setStatus(chosen, "approved")}
            >
              <Check aria-hidden />
              {t.approve}
            </Button>
            <Button
              variant="outline"
              className={adminButton}
              disabled={pending}
              onClick={() => setStatus(chosen, "hidden")}
            >
              <EyeOff aria-hidden />
              {t.hide}
            </Button>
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

      <ul className="grid gap-3 lg:grid-cols-2">
        {entries.map((e) => (
          <li
            key={e.id}
            className={cn(
              "flex flex-col rounded-xl border bg-card shadow-xs",
              selected.has(e.id) &&
                "ring-2 ring-primary ring-offset-2 ring-offset-background",
              e.status === "hidden" && "opacity-75",
            )}
          >
            <div className="flex items-start gap-1 p-1 pb-0">
              <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
                <Checkbox
                  checked={selected.has(e.id)}
                  onCheckedChange={(on) => toggle(e.id, on === true)}
                  aria-label={t.select(e.authorName)}
                />
              </label>
              <div className="min-w-0 flex-1 py-2">
                <p className="truncate font-semibold">{e.authorName}</p>
                <p className="text-sm text-muted-foreground">
                  {e.invitationId && e.invitationName ? (
                    <Link
                      href={`/admin/zaproszenia/${e.invitationId}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {e.invitationName}
                    </Link>
                  ) : (
                    t.source[e.source]
                  )}
                  {" · "}
                  {formatDayMonth(new Date(e.createdAt))},{" "}
                  {formatTime(new Date(e.createdAt))}
                </p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11 shrink-0 md:size-8"
                    aria-label={`${t.actions}: ${e.authorName}`}
                  >
                    <MoreHorizontal aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {!e.sealed && (
                    <DropdownMenuItem
                      className={item}
                      onSelect={() => setReplying(e)}
                    >
                      <MessageSquareReply aria-hidden />
                      {e.coupleReply ? t.editReply : t.reply}
                    </DropdownMenuItem>
                  )}
                  {e.status === "approved" && (
                    <DropdownMenuItem
                      className={item}
                      onSelect={() => run(() => setPinned(e.id, !e.pinned))}
                    >
                      {e.pinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
                      {e.pinned ? t.unpin : t.pin}
                    </DropdownMenuItem>
                  )}
                  {e.sealed && (
                    <DropdownMenuItem
                      className={item}
                      onSelect={() => setConfirm({ kind: "unseal", id: e.id })}
                    >
                      <Unlock aria-hidden />
                      {t.unseal}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    className={item}
                    onSelect={() => setConfirm({ kind: "delete", ids: [e.id] })}
                  >
                    <Trash2 aria-hidden />
                    {t.delete}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="flex flex-wrap gap-1.5 px-4 pt-1">
              {e.sealed ? (
                <Badge variant="secondary">
                  <Hourglass aria-hidden />
                  {t.sealed(formatIsoDay(e.sealedUntil!))}
                </Badge>
              ) : (
                <Badge
                  variant={e.status === "pending" ? "default" : "secondary"}
                >
                  {t.statusLabel[e.status]}
                </Badge>
              )}
              {e.flagged && (
                <Badge variant="destructive">
                  <AlertTriangle aria-hidden />
                  {t.flagged}
                </Badge>
              )}
              {e.pinned && (
                <Badge variant="outline">
                  <Pin aria-hidden />
                  {t.pinned}
                </Badge>
              )}
              {e.source === "table" && (
                <Badge variant="outline">{t.source.table}</Badge>
              )}
              {e.prompt && (
                <Badge variant="outline">
                  {pl.guestbook.prompts[e.prompt].label}
                </Badge>
              )}
            </div>

            <div className="flex-1 space-y-3 px-4 py-3">
              {e.message === null ? (
                <p className="text-sm text-muted-foreground italic">
                  {t.sealedBody}
                </p>
              ) : (
                <p className="leading-relaxed whitespace-pre-line">
                  {e.message}
                </p>
              )}
              {e.signature && (
                <SignatureView
                  d={e.signature}
                  name={e.authorName}
                  ink="text-foreground"
                  className="max-w-48 rounded-md bg-muted/50"
                />
              )}
              {e.coupleReply && (
                <div className="rounded-lg border-l-4 border-primary bg-muted/60 px-3 py-2 text-sm">
                  <p className="font-medium text-muted-foreground">
                    {pl.guestbook.coupleReply}
                  </p>
                  <p className="whitespace-pre-line">{e.coupleReply}</p>
                </div>
              )}
            </div>

            {(!e.sealed || e.hearts > 0) && (
              <div className="flex flex-wrap items-center gap-2 border-t px-3 py-2">
                {!e.sealed && e.status !== "approved" && (
                  <Button
                    size="sm"
                    className={adminButton}
                    disabled={pending}
                    onClick={() => setStatus([e.id], "approved")}
                  >
                    <Check aria-hidden />
                    {e.status === "hidden" ? t.restore : t.approve}
                  </Button>
                )}
                {!e.sealed && e.status !== "hidden" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className={adminButton}
                    disabled={pending}
                    onClick={() => setStatus([e.id], "hidden")}
                  >
                    <EyeOff aria-hidden />
                    {t.hide}
                  </Button>
                )}
                {!e.sealed && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className={adminButton}
                    onClick={() => setReplying(e)}
                  >
                    <MessageSquareReply aria-hidden />
                    {e.coupleReply ? t.editReply : t.reply}
                  </Button>
                )}
                {e.hearts > 0 && (
                  <span className="ml-auto flex items-center gap-1 text-sm text-muted-foreground">
                    <Heart aria-hidden className="size-4" />
                    {t.hearts(e.hearts)}
                  </span>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-2">
          <Button
            asChild={!!hrefFor.prev}
            variant="outline"
            className={adminButton}
            disabled={!hrefFor.prev}
          >
            {hrefFor.prev ? (
              <Link href={hrefFor.prev} aria-label={t.prev}>
                <ChevronLeft aria-hidden />
              </Link>
            ) : (
              <span aria-label={t.prev}>
                <ChevronLeft aria-hidden />
              </span>
            )}
          </Button>
          <span className="text-sm text-muted-foreground tabular-nums">
            {t.page(page, pages)}
          </span>
          <Button
            asChild={!!hrefFor.next}
            variant="outline"
            className={adminButton}
            disabled={!hrefFor.next}
          >
            {hrefFor.next ? (
              <Link href={hrefFor.next} aria-label={t.next}>
                <ChevronRight aria-hidden />
              </Link>
            ) : (
              <span aria-label={t.next}>
                <ChevronRight aria-hidden />
              </span>
            )}
          </Button>
        </nav>
      )}

      <AlertDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.kind === "unseal"
                ? t.unsealTitle
                : t.deleteTitle(confirm?.ids.length ?? 1)}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.kind === "unseal" ? t.unsealBody : t.deleteBody}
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
                if (c.kind === "delete") {
                  run(
                    () => deleteEntries(c.ids),
                    () => setSelected(new Set()),
                  );
                } else {
                  run(() => unsealEntry(c.id));
                }
              }}
            >
              {confirm?.kind === "unseal" ? t.unsealConfirm : t.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ReplyDialog entry={replying} onClose={() => setReplying(null)} />
    </div>
  );
}

function ReplyDialog({
  entry,
  onClose,
}: {
  entry: AdminEntry | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={entry !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        {entry && <ReplyForm key={entry.id} entry={entry} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function ReplyForm({
  entry,
  onDone,
}: {
  entry: AdminEntry;
  onDone: () => void;
}) {
  const router = useRouter();
  const [reply, setReply] = useState(entry.coupleReply ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="grid gap-4"
      onSubmit={(ev) => {
        ev.preventDefault();
        start(async () => {
          const res = await saveReply({ id: entry.id, reply });
          if (!res.ok) {
            setError(res.fields.reply ?? t.failed);
            return;
          }
          toast.success(t.replied);
          onDone();
          router.refresh();
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>
          {entry.coupleReply ? t.editReply : t.reply}: {entry.authorName}
        </DialogTitle>
        <DialogDescription className="line-clamp-4 whitespace-pre-line">
          {entry.message}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-1.5">
        <Label htmlFor="gb-reply">{t.replyLabel}</Label>
        <Textarea
          id="gb-reply"
          value={reply}
          rows={4}
          maxLength={REPLY_MAX}
          onChange={(ev) => setReply(ev.target.value)}
          aria-describedby="gb-reply-hint"
          className="text-base md:text-sm"
        />
        <p id="gb-reply-hint" className="text-sm text-muted-foreground">
          {t.replyHint}
        </p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          className={adminButton}
          onClick={onDone}
        >
          {t.cancel}
        </Button>
        <Button type="submit" className={adminButton} disabled={pending}>
          {t.replySave}
        </Button>
      </DialogFooter>
    </form>
  );
}
