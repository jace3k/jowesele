"use client";

import { useState, useTransition } from "react";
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
import { pl } from "@/content/pl";

/**
 * Controlled confirmation for one planner action (delete, new link). Stays
 * open with an inline error when `onConfirm` resolves false.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  body,
  confirm,
  destructive = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: string;
  confirm: string;
  destructive?: boolean;
  onConfirm: () => Promise<boolean>;
}) {
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setFailed(false);
        onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        {failed && (
          <p role="alert" className="text-sm text-destructive">
            {pl.admin.plan.actionFailed}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel className={adminButton} disabled={pending}>
            {pl.common.cancel}
          </AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? "destructive" : "default"}
            className={adminButton}
            disabled={pending}
            onClick={(e) => {
              e.preventDefault();
              startTransition(async () => {
                const ok = await onConfirm().catch(() => false);
                if (ok) onOpenChange(false);
                else setFailed(true);
              });
            }}
          >
            {pending ? pl.common.loading : confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
