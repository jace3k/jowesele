"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { shiftScheduleItems } from "@/app/admin/(panel)/plan/actions";
import { adminButton, adminControl } from "@/components/admin/controls";
import { Field } from "@/components/admin/invitations/invitation-form";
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
import { pl } from "@/content/pl";
import type { AdminPlanItem } from "@/lib/schedule/admin";
import { shiftSchema } from "@/lib/validation/schedule";

const t = pl.admin.plan.shiftDialog;
const PRESETS = [-15, 5, 10, 15, 30];

/** "Move this and later steps by N minutes". */
export function ShiftDialog({
  item,
  laterCount,
  onClose,
}: {
  item: AdminPlanItem;
  /** Steps after this one in the same event (they move too). */
  laterCount: number;
  onClose: () => void;
}) {
  const router = useRouter();
  const uid = useId();
  const [value, setValue] = useState("15");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { itemId: item.id, minutes: Number(value.trim()) };
    const local = shiftSchema.safeParse(payload);
    if (!local.success || value.trim() === "") {
      setError(local.error?.issues[0]?.message ?? t.minutesHint);
      return;
    }
    startTransition(async () => {
      try {
        const res = await shiftScheduleItems(payload);
        if (!res.ok) {
          setError(
            res.error === "invalid"
              ? (Object.values(res.fields)[0] ?? t.minutesHint)
              : pl.admin.plan.form.notFound,
          );
          return;
        }
        toast.success(t.moved(res.moved));
      } catch {
        setError(pl.common.errorGeneric);
        return;
      }
      router.refresh();
      onClose();
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>
            {t.body(item.title, laterCount)}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="grid gap-4">
          <Field
            id={`${uid}minutes`}
            label={t.minutes}
            hint={t.minutesHint}
            error={error ?? undefined}
          >
            {(a) => (
              <Input
                {...a}
                inputMode="numeric"
                className={`${adminControl} w-32`}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setError(null);
                }}
              />
            )}
          </Field>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((n) => (
              <Button
                key={n}
                type="button"
                variant="outline"
                size="sm"
                className={adminButton}
                aria-pressed={value === String(n)}
                onClick={() => {
                  setValue(String(n));
                  setError(null);
                }}
              >
                {n > 0 ? t.later(n) : `${n} min`}
              </Button>
            ))}
          </div>
          <DialogFooter className="gap-2">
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
              {pending ? pl.common.loading : t.confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
