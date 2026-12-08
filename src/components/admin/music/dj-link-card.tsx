"use client";

import { Copy, ExternalLink, Link2, Link2Off, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  disableDjLink,
  regenerateDjLink,
} from "@/app/admin/(panel)/muzyka/actions";
import { adminButton, adminControl } from "@/components/admin/controls";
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
import { Input } from "@/components/ui/input";
import { pl } from "@/content/pl";

const t = pl.admin.music.dj;

/** Create / copy / regenerate / turn off the read-only DJ link. */
export function DjLinkCard({ url }: { url: string | null }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState<"regenerate" | "disable" | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean }>) =>
    start(async () => {
      const res = await fn();
      if (res.ok) toast.success(pl.admin.music.saved);
      else toast.error(pl.admin.music.failed);
      setConfirm(null);
      router.refresh();
    });

  return (
    <section className="grid gap-4 rounded-xl border bg-card p-4 md:p-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t.linkTitle}</h2>
        <p className="text-sm text-muted-foreground">{t.linkHint}</p>
      </div>
      {url ? (
        <>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="dj-url" className="sr-only">
              {t.linkTitle}
            </label>
            <Input
              id="dj-url"
              readOnly
              value={url}
              onFocus={(e) => e.currentTarget.select()}
              className={`${adminControl} font-mono`}
            />
            <Button
              className={adminButton}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  toast.success(t.copied);
                } catch {
                  toast.error(pl.admin.music.failed);
                }
              }}
            >
              <Copy aria-hidden />
              {t.copy}
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className={adminButton}>
              <a href={url} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden />
                {t.open}
              </a>
            </Button>
            <Button
              variant="outline"
              className={adminButton}
              disabled={pending}
              onClick={() => setConfirm("regenerate")}
            >
              <RefreshCw aria-hidden />
              {t.regenerate}
            </Button>
            <Button
              variant="ghost"
              className={`${adminButton} text-destructive`}
              disabled={pending}
              onClick={() => setConfirm("disable")}
            >
              <Link2Off aria-hidden />
              {t.disable}
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">{t.linkOff}</p>
          <Button
            className={adminButton}
            disabled={pending}
            onClick={() => run(regenerateDjLink)}
          >
            <Link2 aria-hidden />
            {t.create}
          </Button>
        </div>
      )}

      <AlertDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "disable" ? t.disableTitle : t.regenerateTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "disable" ? t.disableBody : t.regenerateBody}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={adminButton}>
              {pl.admin.music.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              className={adminButton}
              disabled={pending}
              onClick={(e) => {
                e.preventDefault();
                run(confirm === "disable" ? disableDjLink : regenerateDjLink);
              }}
            >
              {t.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
