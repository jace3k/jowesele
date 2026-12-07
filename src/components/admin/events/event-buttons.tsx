"use client";

import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteEvent } from "@/app/admin/(panel)/wydarzenia/actions";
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
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";

const t = pl.admin.events;

export function BackToEventsButton() {
  return (
    <Button asChild variant="outline" className={adminButton}>
      <Link href="/admin/wydarzenia">
        <ArrowLeft aria-hidden />
        {t.backToList}
      </Link>
    </Button>
  );
}

/** Header action of the edit page: delete the event after a confirmation. */
export function DeleteEventButton({
  id,
  name,
  invitations,
  answers,
}: {
  id: string;
  name: string;
  /** How many invitations lose the event. */
  invitations: number;
  /** How many guest answers to it get deleted. */
  answers: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className={`${adminButton} text-destructive hover:text-destructive`}
        onClick={() => setOpen(true)}
      >
        <Trash2 aria-hidden />
        {t.delete}
      </Button>
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (pending) return;
          setFailed(false);
          setOpen(next);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.deleteBody(name, invitations, answers)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {failed && (
            <p role="alert" className="text-sm text-destructive">
              {t.actionFailed}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel className={adminButton} disabled={pending}>
              {pl.common.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className={adminButton}
              disabled={pending}
              onClick={(e) => {
                e.preventDefault();
                startTransition(async () => {
                  const res = await deleteEvent(id);
                  if (res.ok) router.push("/admin/wydarzenia");
                  else setFailed(true);
                });
              }}
            >
              {pending ? pl.common.loading : t.deleteConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
