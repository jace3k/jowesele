"use client";

import {
  FileDown,
  Link2,
  MoreHorizontal,
  Pencil,
  QrCode,
  RefreshCw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { adminIconButton } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pl } from "@/content/pl";
import { copyText } from "./copy-button";
import { DeleteDialog, QrDialog, RegenerateDialog } from "./invitation-dialogs";
import { invitationPdfSrc, PDF_BGS, PDF_SIZES } from "./pdf-menu";

const t = pl.admin.invitations;

/** Per-row "⋯" menu; dialogs render outside the menu so focus returns cleanly. */
export function InvitationRowActions({
  id,
  displayName,
  token,
  link,
}: {
  id: string;
  displayName: string;
  token: string;
  link: string;
}) {
  const [dialog, setDialog] = useState<"qr" | "regenerate" | "delete" | null>(
    null,
  );
  const [copied, setCopied] = useState<boolean | null>(null);
  const close = (open: boolean) => !open && setDialog(null);

  return (
    <>
      <DropdownMenu onOpenChange={(open) => open && setCopied(null)}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className={adminIconButton}
            aria-label={t.rowActions(displayName)}
          >
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52">
          <DropdownMenuItem asChild className="min-h-11 md:min-h-8">
            <Link href={`/admin/zaproszenia/${id}`}>
              <Pencil aria-hidden />
              {t.edit}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-11 md:min-h-8"
            onSelect={async (e) => {
              e.preventDefault();
              setCopied(await copyText(link));
            }}
          >
            <Link2 aria-hidden />
            <span aria-live="polite">
              {copied === true
                ? t.copied
                : copied === false
                  ? t.copyFailed
                  : t.copyLink}
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-11 md:min-h-8"
            onSelect={() => setDialog("qr")}
          >
            <QrCode aria-hidden />
            {t.showQr}
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="min-h-11 gap-2 md:min-h-8">
              <FileDown aria-hidden className="size-4 text-muted-foreground" />
              {t.pdf.single}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="min-w-48">
              {PDF_SIZES.flatMap((size) =>
                PDF_BGS.map((bg) => (
                  <DropdownMenuItem
                    key={`${size}-${bg}`}
                    asChild
                    className="min-h-11 md:min-h-8"
                  >
                    <a href={invitationPdfSrc(id, size, bg)} download>
                      {t.pdf.item(size, bg)}
                    </a>
                  </DropdownMenuItem>
                )),
              )}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="min-h-11 md:min-h-8"
            onSelect={() => setDialog("regenerate")}
          >
            <RefreshCw aria-hidden />
            {t.regenerate}
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            className="min-h-11 md:min-h-8"
            onSelect={() => setDialog("delete")}
          >
            <Trash2 aria-hidden />
            {t.delete}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <QrDialog
        open={dialog === "qr"}
        onOpenChange={close}
        id={id}
        displayName={displayName}
        token={token}
      />
      <RegenerateDialog
        open={dialog === "regenerate"}
        onOpenChange={close}
        id={id}
      />
      <DeleteDialog
        open={dialog === "delete"}
        onOpenChange={close}
        id={id}
        displayName={displayName}
      />
    </>
  );
}
