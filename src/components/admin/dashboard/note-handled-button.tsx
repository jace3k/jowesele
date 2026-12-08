"use client";

import { Check, RotateCcw } from "lucide-react";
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
  handled,
}: {
  invitationId: string;
  handled: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const Icon = handled ? RotateCcw : Check;
  return (
    <Button
      type="button"
      size="sm"
      variant={handled ? "ghost" : "outline"}
      className={adminButton}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await setNoteHandled({ invitationId, handled: !handled });
          if (!res.ok) toast.error(t.failed);
        })
      }
    >
      <Icon aria-hidden />
      {handled ? t.unhandle : t.handle}
    </Button>
  );
}
