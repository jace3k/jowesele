"use client";

import { RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";
import { DeleteDialog, RegenerateDialog } from "./invitation-dialogs";

const t = pl.admin.invitations;

export function RegenerateButton({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="h-11 w-full md:h-9"
        onClick={() => setOpen(true)}
      >
        <RefreshCw aria-hidden />
        {t.regenerate}
      </Button>
      <RegenerateDialog open={open} onOpenChange={setOpen} id={id} />
    </>
  );
}

export function DeleteButton({
  id,
  displayName,
}: {
  id: string;
  displayName: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="destructive"
        className="h-11 w-full md:h-9"
        onClick={() => setOpen(true)}
      >
        <Trash2 aria-hidden />
        {t.delete}
      </Button>
      <DeleteDialog
        open={open}
        onOpenChange={setOpen}
        id={id}
        displayName={displayName}
        redirectTo="/admin/zaproszenia"
      />
    </>
  );
}
