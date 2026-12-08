"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import { addAdminSong, updateSong } from "@/app/admin/(panel)/muzyka/actions";
import { adminButton, adminControl } from "@/components/admin/controls";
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
import { Textarea } from "@/components/ui/textarea";
import { pl } from "@/content/pl";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import {
  adminSongSchema,
  ARTIST_MAX,
  DEDICATION_ADMIN_MAX,
  LINK_MAX,
  NAME_MAX,
  SONG_KINDS,
  TITLE_MAX,
  type AdminSongInput,
} from "@/lib/validation/music";

const t = pl.admin.music;

export type SongDraft = AdminSongInput & { id?: string };

const EMPTY: SongDraft = {
  kind: "must_play",
  title: "",
  artist: "",
  link: "",
  dedication: "",
  requesterName: "",
};

/** "Dodaj utwór" button with its dialog. */
export function AddSongButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className={adminButton} onClick={() => setOpen(true)}>
        <Plus aria-hidden />
        {t.add}
      </Button>
      <SongDialog draft={open ? EMPTY : null} onClose={() => setOpen(false)} />
    </>
  );
}

/** Add (draft without id) or edit a song; `null` closes it. */
export function SongDialog({
  draft,
  onClose,
}: {
  draft: SongDraft | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={draft !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        {draft && (
          <SongForm key={draft.id ?? "new"} draft={draft} onDone={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function SongForm({ draft, onDone }: { draft: SongDraft; onDone: () => void }) {
  const router = useRouter();
  const [v, setV] = useState<SongDraft>(draft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const set = <K extends keyof SongDraft>(k: K, val: SongDraft[K]) =>
    setV((cur) => ({ ...cur, [k]: val }));

  const save = () => {
    const { id, ...input } = v;
    const parsed = adminSongSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    start(async () => {
      const res = id
        ? await updateSong({ ...input, id })
        : await addAdminSong(input);
      if (!res.ok) return setErrors(res.fields);
      toast.success(id ? t.saved : t.added);
      onDone();
      router.refresh();
    });
  };

  const field = (
    key: "title" | "artist" | "link" | "requesterName",
    label: string,
    max: number,
    type = "text",
  ) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`song-${key}`}>{label}</Label>
      <Input
        id={`song-${key}`}
        type={type}
        value={v[key] ?? ""}
        maxLength={max}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={errors[key] ? `song-${key}-err` : undefined}
        className={adminControl}
      />
      {errors[key] && (
        <p
          id={`song-${key}-err`}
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
        {!v.id && <DialogDescription>{t.addHint}</DialogDescription>}
      </DialogHeader>
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">{t.fields.kind}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {SONG_KINDS.map((k) => (
            <label
              key={k}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm focus-within:ring-2 focus-within:ring-ring md:min-h-9",
                v.kind === k && "border-primary bg-primary/10 font-medium",
              )}
            >
              <input
                type="radio"
                name="song-kind"
                value={k}
                checked={v.kind === k}
                onChange={() => set("kind", k)}
                className="size-4"
              />
              {t.kind[k]}
            </label>
          ))}
        </div>
      </fieldset>
      {field("title", t.fields.title, TITLE_MAX)}
      {field("artist", t.fields.artist, ARTIST_MAX)}
      {field("link", t.fields.link, LINK_MAX, "url")}
      <div className="grid gap-1.5">
        <Label htmlFor="song-dedication">{t.fields.dedication}</Label>
        <Textarea
          id="song-dedication"
          value={v.dedication ?? ""}
          rows={2}
          maxLength={DEDICATION_ADMIN_MAX}
          onChange={(e) => set("dedication", e.target.value)}
          aria-invalid={errors.dedication ? true : undefined}
          className="text-base md:text-sm"
        />
        {errors.dedication && (
          <p role="alert" className="text-sm text-destructive">
            {errors.dedication}
          </p>
        )}
      </div>
      {field("requesterName", t.fields.requester, NAME_MAX)}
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
          {t.save}
        </Button>
      </DialogFooter>
    </form>
  );
}
