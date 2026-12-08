"use client";

import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Gift,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import {
  deleteMoment,
  moveMoment,
  saveMoment,
} from "@/app/admin/(panel)/muzyka/actions";
import {
  adminButton,
  adminControl,
  adminIconButton,
} from "@/components/admin/controls";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { pl } from "@/content/pl";
import type { Moment } from "@/lib/music/queries";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import {
  ARTIST_MAX,
  LABEL_MAX,
  LINK_MAX,
  momentSchema,
  NOTE_MAX,
  TITLE_MAX,
  type MomentInput,
} from "@/lib/validation/music";

const t = pl.admin.music.moments;

const EMPTY: MomentInput = {
  id: null,
  label: "",
  title: "",
  artist: "",
  link: "",
  note: "",
  surprise: false,
};

function draftOf(m: Moment): MomentInput {
  return {
    id: m.id,
    label: m.label,
    title: m.title ?? "",
    artist: m.artist ?? "",
    link: m.link ?? "",
    note: m.note ?? "",
    surprise: m.surprise,
  };
}

/** Ordered list of the couple's key moments with add / edit / move / delete. */
export function MomentsEditor({ moments }: { moments: Moment[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<MomentInput | null>(null);
  const [deleting, setDeleting] = useState<Moment | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean }>, success?: string) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) toast.error(pl.admin.music.failed);
      else if (success) toast.success(success);
      router.refresh();
    });

  const unused = t.presets.filter(
    (p) => !moments.some((m) => m.label.toLowerCase() === p.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          className={adminButton}
          onClick={() => setEditing({ ...EMPTY })}
        >
          <Plus aria-hidden />
          {t.add}
        </Button>
        {unused.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {t.suggestions}:
            </span>
            {unused.map((label) => (
              <Button
                key={label}
                variant="outline"
                size="sm"
                className={adminButton}
                onClick={() => setEditing({ ...EMPTY, label })}
              >
                <Plus aria-hidden />
                {label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {moments.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-12 text-center text-muted-foreground">
          {t.empty}
        </p>
      ) : (
        <ol className="divide-y rounded-xl border bg-card shadow-xs">
          {moments.map((m, i) => (
            <li key={m.id} className="flex items-start gap-3 p-3">
              <span
                aria-hidden
                className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary tabular-nums"
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {m.label}
                  {m.surprise && (
                    <Badge variant="secondary">
                      <Gift aria-hidden />
                      {t.surpriseBadge}
                    </Badge>
                  )}
                </p>
                <p
                  className={cn(
                    "text-sm break-words",
                    !m.title && "text-muted-foreground italic",
                  )}
                >
                  {m.title
                    ? `${m.title}${m.artist ? ` · ${m.artist}` : ""}`
                    : t.noSong}
                </p>
                {m.note && (
                  <p className="text-sm text-muted-foreground">{m.note}</p>
                )}
                {m.link && (
                  <a
                    href={m.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline md:min-h-8"
                  >
                    <ExternalLink aria-hidden className="size-4" />
                    {m.linkPlatform && pl.admin.music.platform[m.linkPlatform]}
                  </a>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className={adminIconButton}
                  disabled={pending || i === 0}
                  aria-label={t.moveUp(m.label)}
                  onClick={() => run(() => moveMoment(m.id, "up"))}
                >
                  <ArrowUp aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className={adminIconButton}
                  disabled={pending || i === moments.length - 1}
                  aria-label={t.moveDown(m.label)}
                  onClick={() => run(() => moveMoment(m.id, "down"))}
                >
                  <ArrowDown aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className={adminIconButton}
                  aria-label={t.edit(m.label)}
                  onClick={() => setEditing(draftOf(m))}
                >
                  <Pencil aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(adminIconButton, "text-destructive")}
                  aria-label={t.delete(m.label)}
                  onClick={() => setDeleting(m)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <Dialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          {editing && (
            <MomentForm
              key={editing.id ?? editing.label}
              draft={editing}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.label}. {t.deleteBody}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={adminButton}>
              {pl.admin.music.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              className={cn(
                adminButton,
                "bg-destructive text-white hover:bg-destructive/90",
              )}
              onClick={() => {
                const m = deleting;
                if (m) run(() => deleteMoment(m.id), t.deleted);
              }}
            >
              {pl.admin.music.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function MomentForm({
  draft,
  onDone,
}: {
  draft: MomentInput;
  onDone: () => void;
}) {
  const router = useRouter();
  const [v, setV] = useState<MomentInput>(draft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const set = <K extends keyof MomentInput>(k: K, val: MomentInput[K]) =>
    setV((cur) => ({ ...cur, [k]: val }));

  const save = () => {
    const parsed = momentSchema.safeParse(v);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    start(async () => {
      const res = await saveMoment(v);
      if (!res.ok) return setErrors(res.fields);
      toast.success(t.saved);
      onDone();
      router.refresh();
    });
  };

  const field = (
    key: "label" | "title" | "artist" | "link" | "note",
    label: string,
    max: number,
    type = "text",
  ) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`moment-${key}`}>{label}</Label>
      <Input
        id={`moment-${key}`}
        type={type}
        value={(v[key] as string | null) ?? ""}
        maxLength={max}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={errors[key] ? `moment-${key}-err` : undefined}
        className={adminControl}
      />
      {errors[key] && (
        <p
          id={`moment-${key}-err`}
          role="alert"
          className="text-sm text-destructive"
        >
          {errors[key]}
        </p>
      )}
    </div>
  );

  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <DialogHeader>
        <DialogTitle>{v.id ? t.editTitle : t.addTitle}</DialogTitle>
        <DialogDescription className="sr-only">
          {pl.admin.music.moments.description}
        </DialogDescription>
      </DialogHeader>
      {field("label", t.label, LABEL_MAX)}
      {field("title", t.title, TITLE_MAX)}
      {field("artist", t.artist, ARTIST_MAX)}
      {field("link", t.link, LINK_MAX, "url")}
      {field("note", t.note, NOTE_MAX)}
      <div className="flex min-h-11 items-center justify-between gap-4">
        <Label htmlFor="moment-surprise">{t.surprise}</Label>
        <Switch
          id="moment-surprise"
          checked={v.surprise}
          onCheckedChange={(on) => set("surprise", on)}
        />
      </div>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          className={adminButton}
          onClick={onDone}
        >
          {pl.admin.music.cancel}
        </Button>
        <Button type="submit" className={adminButton} disabled={pending}>
          {t.save}
        </Button>
      </DialogFooter>
    </form>
  );
}
