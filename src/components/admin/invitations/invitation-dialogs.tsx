"use client";

import { Download } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  deleteInvitation,
  regenerateInvitationCode,
  resetInvitation,
} from "@/app/admin/(panel)/zaproszenia/actions";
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
import { adminButton } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { pl } from "@/content/pl";
import { qrSrc } from "./qr-src";

const t = pl.admin.invitations;

type Controlled = { open: boolean; onOpenChange: (open: boolean) => void };
type Target = { id: string; displayName: string; token: string };

export function QrDownloads({ id, token }: { id: string; token: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild variant="outline" className={adminButton}>
        <a href={qrSrc(id, token, "&download=1")} download>
          <Download aria-hidden />
          {t.downloadSvg}
        </a>
      </Button>
      <Button asChild variant="outline" className={adminButton}>
        <a href={qrSrc(id, token, "&format=png&download=1")} download>
          <Download aria-hidden />
          {t.downloadPng}
        </a>
      </Button>
    </div>
  );
}

export function QrDialog({
  open,
  onOpenChange,
  id,
  displayName,
  token,
}: Controlled & Target) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t.qrTitle}</DialogTitle>
          <DialogDescription>{displayName}</DialogDescription>
        </DialogHeader>
        {/* eslint-disable-next-line @next/next/no-img-element -- auth-gated route, not a static asset */}
        <img
          src={qrSrc(id, token)}
          alt={t.qrAlt(displayName)}
          width={320}
          height={320}
          className="mx-auto aspect-square w-full max-w-72 rounded-lg border bg-white"
        />
        <p className="text-center font-mono text-2xl tracking-[0.3em]">
          {token}
        </p>
        <QrDownloads id={id} token={token} />
      </DialogContent>
    </Dialog>
  );
}

/** Confirmation wrapper that keeps the dialog open while the action runs. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  body,
  confirm,
  onConfirm,
}: Controlled & {
  title: string;
  body: string;
  confirm: string;
  onConfirm: () => Promise<boolean>;
}) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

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
                const ok = await onConfirm();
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

export function RegenerateDialog({
  id,
  ...props
}: Controlled & { id: string }) {
  const router = useRouter();
  return (
    <ConfirmDialog
      {...props}
      title={t.regenerateTitle}
      body={t.regenerateBody}
      confirm={t.regenerateConfirm}
      onConfirm={async () => {
        const res = await regenerateInvitationCode(id);
        if (res.ok) router.refresh();
        return res.ok;
      }}
    />
  );
}

export function DeleteDialog({
  id,
  displayName,
  redirectTo,
  ...props
}: Controlled & { id: string; displayName: string; redirectTo?: string }) {
  const router = useRouter();
  return (
    <ConfirmDialog
      {...props}
      title={t.deleteTitle}
      body={t.deleteBody(displayName)}
      confirm={t.deleteConfirm}
      onConfirm={async () => {
        const res = await deleteInvitation(id);
        if (res.ok) {
          if (redirectTo) router.push(redirectTo);
          else router.refresh();
        }
        return res.ok;
      }}
    />
  );
}

export function ResetDialog({
  id,
  displayName,
  ...props
}: Controlled & { id: string; displayName: string }) {
  const router = useRouter();
  return (
    <ConfirmDialog
      {...props}
      title={t.resetTitle}
      body={t.resetBody(displayName)}
      confirm={t.resetConfirm}
      onConfirm={async () => {
        const res = await resetInvitation(id);
        if (res.ok) router.refresh();
        return res.ok;
      }}
    />
  );
}
