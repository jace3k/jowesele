"use client";

import {
  ArrowLeft,
  ChevronDown,
  Download,
  FileDown,
  QrCode,
  RefreshCw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pl } from "@/content/pl";
import { CopyButton } from "./copy-button";
import { DeleteDialog, RegenerateDialog } from "./invitation-dialogs";
import { invitationPdfSrc, PDF_BGS, PDF_SIZES } from "./pdf-menu";
import { qrSrc } from "./qr-src";

const t = pl.admin.invitations;

/** The one button look shared by every action on the invitation pages. */
export const actionButton = "h-11 md:h-9";

export function BackButton() {
  return (
    <Button asChild variant="outline" className={actionButton}>
      <Link href="/admin/zaproszenia">
        <ArrowLeft aria-hidden />
        {t.backToList}
      </Link>
    </Button>
  );
}

/** Footer actions of the edit page: back, copy, downloads, regenerate, delete. */
export function InvitationToolbar({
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
  const [dialog, setDialog] = useState<"regenerate" | "delete" | null>(null);
  const close = (open: boolean) => !open && setDialog(null);

  return (
    <>
      <BackButton />
      <CopyButton value={link} className={actionButton} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className={actionButton}>
            <QrCode aria-hidden />
            {t.qrMenu}
            <ChevronDown aria-hidden className="opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top">
          <DropdownMenuItem asChild className="min-h-11 md:min-h-8">
            <a href={qrSrc(id, token, "&download=1")} download>
              <Download aria-hidden />
              {t.downloadSvg}
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="min-h-11 md:min-h-8">
            <a href={qrSrc(id, token, "&format=png&download=1")} download>
              <Download aria-hidden />
              {t.downloadPng}
            </a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className={actionButton}>
            <FileDown aria-hidden />
            {t.pdf.single}
            <ChevronDown aria-hidden className="opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top">
          {PDF_SIZES.map((size, i) => (
            <div key={size}>
              {i > 0 && <DropdownMenuSeparator />}
              <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                {t.pdf.sizes[size]}
              </DropdownMenuLabel>
              {PDF_BGS.map((bg) => (
                <DropdownMenuItem
                  key={bg}
                  asChild
                  className="min-h-11 md:min-h-8"
                >
                  <a href={invitationPdfSrc(id, size, bg)} download>
                    <FileDown aria-hidden />
                    {t.pdf[bg]}
                  </a>
                </DropdownMenuItem>
              ))}
            </div>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button
        type="button"
        variant="outline"
        className={actionButton}
        onClick={() => setDialog("regenerate")}
      >
        <RefreshCw aria-hidden />
        {t.regenerate}
      </Button>
      <Button
        type="button"
        variant="outline"
        className={`${actionButton} text-destructive hover:text-destructive`}
        onClick={() => setDialog("delete")}
      >
        <Trash2 aria-hidden />
        {t.delete}
      </Button>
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
        redirectTo="/admin/zaproszenia"
      />
    </>
  );
}
