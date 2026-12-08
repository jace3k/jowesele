"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { createTask, updateTask } from "@/app/admin/(panel)/actions";
import { adminButton, adminControl } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { pl } from "@/content/pl";
import type { AdminTask } from "@/lib/admin/dashboard";
import { taskInputSchema } from "@/lib/validation/dashboard";

const t = pl.admin.dashboard.tasks;
const BOTH = "__both__";

/** Add a task (no `task`) or edit one; validates with the server's schema first. */
export function TaskForm({
  task,
  admins,
  onDone,
  onCancel,
}: {
  task?: AdminTask;
  admins: { id: string; name: string }[];
  onDone?: () => void;
  onCancel?: () => void;
}) {
  const id = useId();
  const [title, setTitle] = useState(task?.title ?? "");
  const [dueOn, setDueOn] = useState(task?.dueOn ?? "");
  const [assignee, setAssignee] = useState(task?.assigneeId ?? BOTH);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    const input = {
      title,
      dueOn: dueOn || null,
      assigneeId: assignee === BOTH ? null : assignee,
    };
    const check = taskInputSchema.safeParse(input);
    if (!check.success) {
      setError(check.error.issues[0]?.message ?? t.failed);
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = task
        ? await updateTask({ ...input, id: task.id })
        : await createTask(input);
      if (!res.ok) {
        setError(res.errors?.title ?? null);
        if (!res.errors?.title) toast.error(t.failed);
        return;
      }
      if (!task) {
        setTitle("");
        setDueOn("");
        setAssignee(BOTH);
      }
      onDone?.();
    });
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="flex min-w-0 flex-col gap-1.5 sm:flex-1 sm:basis-56">
        <Label htmlFor={`${id}-title`}>{t.titleLabel}</Label>
        <Input
          id={`${id}-title`}
          value={title}
          maxLength={200}
          placeholder={t.titlePlaceholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={adminControl}
          onChange={(e) => setTitle(e.target.value)}
        />
        {error && (
          <p
            id={`${id}-error`}
            role="alert"
            className="text-sm text-destructive"
          >
            {error}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1.5 sm:w-44">
        <Label htmlFor={`${id}-due`}>{t.dueLabel}</Label>
        <Input
          id={`${id}-due`}
          type="date"
          value={dueOn}
          className={adminControl}
          onChange={(e) => setDueOn(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1.5 sm:w-44">
        <Label id={`${id}-who`}>{t.assigneeLabel}</Label>
        <Select value={assignee} onValueChange={setAssignee}>
          <SelectTrigger
            aria-labelledby={`${id}-who`}
            className={`w-full ${adminControl}`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={BOTH}>{t.both}</SelectItem>
            {admins.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex gap-2 sm:pt-6">
        <Button type="submit" disabled={pending} className={adminButton}>
          {task ? t.save : t.add}
        </Button>
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            className={adminButton}
            onClick={onCancel}
          >
            {t.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}
