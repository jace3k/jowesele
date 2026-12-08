"use client";

import { cn } from "cn";
import { Pencil, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteTask, setTaskDone } from "@/app/admin/(panel)/actions";
import { adminButton, adminIconButton } from "@/components/admin/controls";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { pl } from "@/content/pl";
import type { AdminTask } from "@/lib/admin/dashboard";
import { daysUntil, formatIsoDay } from "@/lib/dates";
import { TaskForm } from "./task-form";

const t = pl.admin.dashboard.tasks;
type Admins = { id: string; name: string }[];

/** "po terminie · …", "dziś", "jutro" or the date (Warsaw calendar days). */
function dueLabel(dueOn: string): { text: string; overdue: boolean } {
  const days = daysUntil(dueOn);
  if (days < 0) return { text: t.overdue(formatIsoDay(dueOn)), overdue: true };
  if (days === 0) return { text: t.today, overdue: false };
  if (days === 1) return { text: t.tomorrow, overdue: false };
  return { text: formatIsoDay(dueOn), overdue: false };
}

function TaskRow({ task, admins }: { task: AdminTask; admins: Admins }) {
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const done = task.doneAt !== null;
  const due = task.dueOn && !done ? dueLabel(task.dueOn) : null;

  function run(action: () => Promise<{ ok: boolean }>) {
    startTransition(async () => {
      const res = await action();
      if (!res.ok) toast.error(t.failed);
    });
  }

  return (
    <li className="flex items-center gap-1 py-1 pr-2 pl-1.5 md:pr-3 md:pl-2.5">
      <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-2">
        <Checkbox
          checked={done}
          disabled={pending}
          aria-label={
            done ? `${t.undo}: ${task.title}` : t.markDone(task.title)
          }
          onCheckedChange={(v) =>
            run(() => setTaskDone({ id: task.id, done: v === true }))
          }
        />
        <span className="min-w-0">
          <span
            className={cn(
              "block break-words",
              done && "text-muted-foreground line-through",
            )}
          >
            {task.title}
          </span>
          {(due || task.assigneeName) && (
            <span className="block text-sm text-muted-foreground">
              {task.assigneeName}
              {due && task.assigneeName && " · "}
              {due && (
                <span
                  className={cn(due.overdue && "font-medium text-destructive")}
                >
                  {due.text}
                </span>
              )}
            </span>
          )}
        </span>
      </label>
      {!done && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={adminIconButton}
          aria-label={t.edit(task.title)}
          onClick={() => setEditing(true)}
        >
          <Pencil aria-hidden />
        </Button>
      )}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={adminIconButton}
            aria-label={t.remove(task.title)}
            disabled={pending}
          >
            <Trash2 aria-hidden />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.deleteBody(task.title)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={adminButton}>
              {t.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className={adminButton}
              onClick={() => run(() => deleteTask(task.id))}
            >
              {t.deleteConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.editTitle}</DialogTitle>
          </DialogHeader>
          <TaskForm
            task={task}
            admins={admins}
            onDone={() => setEditing(false)}
            onCancel={() => setEditing(false)}
          />
        </DialogContent>
      </Dialog>
    </li>
  );
}

/** The couple's own tasks under the generated items: open, add form, done. */
export function TaskList({
  open,
  done,
  admins,
}: {
  open: AdminTask[];
  done: AdminTask[];
  admins: Admins;
}) {
  return (
    <div className="border-t">
      {open.length > 0 && (
        <ul className="divide-y">
          {open.map((task) => (
            <TaskRow key={task.id} task={task} admins={admins} />
          ))}
        </ul>
      )}
      <div className="border-t bg-muted/30 px-4 py-4 md:px-5">
        <TaskForm admins={admins} />
      </div>
      {done.length > 0 && (
        <details className="border-t">
          <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-medium text-muted-foreground md:px-5">
            {t.done(done.length)}
          </summary>
          <ul className="divide-y border-t">
            {done.map((task) => (
              <TaskRow key={task.id} task={task} admins={admins} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
