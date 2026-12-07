"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveCrewMember } from "@/app/admin/(panel)/plan/actions";
import { adminButton, adminControl } from "@/components/admin/controls";
import { Field } from "@/components/admin/invitations/invitation-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { pl } from "@/content/pl";
import type { AdminCrewRow } from "@/lib/schedule/admin";
import { crewMemberSchema } from "@/lib/validation/crew";
import { fieldErrors } from "@/lib/validation/invitation-admin";

const f = pl.admin.crew.form;

/** Add or edit one helper. */
export function CrewDialog({
  member,
  onClose,
}: {
  member: AdminCrewRow | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const uid = useId();
  const [values, setValues] = useState({
    name: member?.name ?? "",
    role: member?.role ?? "",
    phone: member?.phone ?? "",
    email: member?.email ?? "",
    adminNote: member?.adminNote ?? "",
    showAsContact: member?.showAsContact ?? false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fid = (name: string) => `${uid}${name}`;

  const set = <K extends keyof typeof values>(
    key: K,
    value: (typeof values)[K],
  ) => setValues((v) => ({ ...v, [key]: value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const local = crewMemberSchema.safeParse(values);
    if (!local.success) {
      setErrors(fieldErrors(local.error));
      setMessage(f.invalid);
      return;
    }
    startTransition(async () => {
      try {
        const res = await saveCrewMember(member?.id ?? null, values);
        if (!res.ok) {
          setErrors(res.error === "invalid" ? res.fields : {});
          setMessage(res.error === "invalid" ? f.invalid : f.notFound);
          return;
        }
      } catch {
        setMessage(pl.common.errorGeneric);
        return;
      }
      toast.success(pl.admin.autosave.saved);
      router.refresh();
      onClose();
    });
  };

  const text = (
    key: "name" | "role" | "phone" | "email",
    label: string,
    opts: {
      hint?: string;
      max: number;
      type?: string;
      inputMode?: "tel" | "email";
    },
  ) => (
    <Field id={fid(key)} label={label} hint={opts.hint} error={errors[key]}>
      {(a) => (
        <Input
          {...a}
          type={opts.type ?? "text"}
          inputMode={opts.inputMode}
          className={adminControl}
          value={values[key]}
          onChange={(e) => set(key, e.target.value)}
          maxLength={opts.max}
        />
      )}
    </Field>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{member ? f.editTitle : f.addTitle}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={submit}
          noValidate
          className="grid gap-4"
          aria-busy={pending}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {text("name", f.name, { max: 80 })}
            {text("role", f.role, { hint: f.roleHint, max: 60 })}
            {text("phone", f.phone, { max: 30, type: "tel", inputMode: "tel" })}
            {text("email", f.email, {
              max: 200,
              type: "email",
              inputMode: "email",
            })}
          </div>
          <Field
            id={fid("adminNote")}
            label={f.adminNote}
            hint={f.adminNoteHint}
            error={errors.adminNote}
          >
            {(a) => (
              <Textarea
                {...a}
                className="min-h-16 text-base md:text-sm"
                value={values.adminNote}
                onChange={(e) => set("adminNote", e.target.value)}
                maxLength={2000}
              />
            )}
          </Field>
          <div className="flex items-start gap-3">
            <Switch
              id={fid("contact")}
              checked={values.showAsContact}
              onCheckedChange={(v) => set("showAsContact", v)}
              aria-describedby={fid("contact-hint")}
              className="mt-0.5"
            />
            <div className="grid gap-0.5">
              <Label htmlFor={fid("contact")}>{f.showAsContact}</Label>
              <p
                id={fid("contact-hint")}
                className="text-xs text-muted-foreground"
              >
                {f.showAsContactHint}
              </p>
            </div>
          </div>
          <DialogFooter className="items-center gap-2">
            <p role="status" className="mr-auto text-sm text-destructive">
              {message}
            </p>
            <Button
              type="button"
              variant="outline"
              className={adminButton}
              onClick={onClose}
              disabled={pending}
            >
              {pl.common.cancel}
            </Button>
            <Button type="submit" className={adminButton} disabled={pending}>
              {pending ? f.saving : f.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
