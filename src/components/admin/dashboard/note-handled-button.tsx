"use client";

import { Check, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { setNoteHandled } from "@/app/admin/(panel)/actions";
import { adminButton } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";

const t = pl.admin.dashboard.notes;

/** "Handled" / "Restore" for one household note. */
export function NoteHandledButton({
  invitationId,
  displayName,
  handled,
  seenUpdatedAt,
}: {
  invitationId: string;
  displayName: string;
  handled: boolean;
  /** The note version on screen (ISO), so a newer note isn't closed unread. */
  seenUpdatedAt: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const Icon = handled ? RotateCcw : Check;
  const label = handled ? t.unhandle : t.handle;
  return (
    <Button
      type="button"
      size="sm"
      variant={handled ? "ghost" : "outline"}
      className={adminButton}
      disabled={pending}
      aria-label={`${label}: ${displayName}`}
      onClick={() =>
        startTransition(async () => {
          const res = await setNoteHandled({
            invitationId,
            handled: !handled,
            seenUpdatedAt,
          });
          if (res.ok) return;
          if (res.stale) {
            toast.info(t.changed);
            router.refresh();
          } else toast.error(t.failed);
        })
      }
    >
      <Icon aria-hidden />
      {label}
    </Button>
  );
}
