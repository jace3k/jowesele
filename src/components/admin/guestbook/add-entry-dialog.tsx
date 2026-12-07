"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { addAdminEntry } from "@/app/admin/(panel)/ksiega-gosci/actions";
import { adminButton, adminControl } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { pl } from "@/content/pl";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import {
  adminEntrySchema,
  AUTHOR_MAX,
  MESSAGE_MAX,
} from "@/lib/validation/guestbook";

const t = pl.admin.guestbook;

/** The couple adds an entry by hand (paper card, SMS wishes…). */
export function AddEntryDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [author, setAuthor] = useState("");
  const [message, setMessage] = useState("");
  const [approved, setApproved] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();

  const save = () => {
    const input = { authorName: author, message, signature: null, approved };
    const parsed = adminEntrySchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    start(async () => {
      const res = await addAdminEntry(input);
      if (!res.ok) return setErrors(res.fields);
      toast.success(t.added);
      setOpen(false);
      setAuthor("");
      setMessage("");
      setErrors({});
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className={adminButton}>
          <Plus aria-hidden />
          {t.add}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          className="grid gap-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t.addTitle}</DialogTitle>
            <DialogDescription>{t.addHint}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor="gb-author">{t.addAuthor}</Label>
            <Input
              id="gb-author"
              value={author}
              maxLength={AUTHOR_MAX}
              onChange={(e) => setAuthor(e.target.value)}
              aria-invalid={errors.authorName ? true : undefined}
              className={adminControl}
            />
            {errors.authorName && (
              <p role="alert" className="text-sm text-destructive">
                {errors.authorName}
              </p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gb-message">{t.addMessage}</Label>
            <Textarea
              id="gb-message"
              value={message}
              rows={6}
              maxLength={MESSAGE_MAX}
              onChange={(e) => setMessage(e.target.value)}
              aria-invalid={errors.message ? true : undefined}
              className="text-base md:text-sm"
            />
            {errors.message && (
              <p role="alert" className="text-sm text-destructive">
                {errors.message}
              </p>
            )}
          </div>
          <div className="flex min-h-11 items-center justify-between gap-4">
            <Label htmlFor="gb-approved">{t.addApproved}</Label>
            <Switch
              id="gb-approved"
              checked={approved}
              onCheckedChange={setApproved}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className={adminButton}
              onClick={() => setOpen(false)}
            >
              {t.cancel}
            </Button>
            <Button type="submit" className={adminButton} disabled={pending}>
              {t.addSave}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
