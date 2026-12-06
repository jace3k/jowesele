"use client";

import {
  ArrowLeft,
  ChevronDown,
  Download,
  FileDown,
  QrCode,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { adminButton } from "@/components/admin/controls";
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
import {
  DeleteDialog,
  RegenerateDialog,
  ResetDialog,
} from "./invitation-dialogs";
import { invitationPdfSrc, PDF_BGS, PDF_SIZES } from "./pdf-menu";
import { qrSrc } from "./qr-src";

const t = pl.admin.invitations;

/** The one button look shared by every action on the invitation pages. */
const actionButton = adminButton;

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

/** Access actions of the edit page: copy, downloads, regenerate. */
export function InvitationAccessActions({
  id,
  token,
  link,
}: {
  id: string;
  token: string;
  link: string;
}) {
  const [regenerateOpen, setRegenerateOpen] = useState(false);

  return (
    <div className="flex flex-wrap gap-2">
      <CopyButton value={link} className={actionButton} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className={actionButton}>
            <QrCode aria-hidden />
            {t.qrMenu}
            <ChevronDown aria-hidden className="opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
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
        <DropdownMenuContent align="start">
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
        onClick={() => setRegenerateOpen(true)}
      >
        <RefreshCw aria-hidden />
        {t.regenerate}
      </Button>
      <RegenerateDialog
        open={regenerateOpen}
        onOpenChange={setRegenerateOpen}
        id={id}
      />
    </div>
  );
}

/** Header action of the edit page: delete the invitation. */
export function DeleteInvitationButton({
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
        variant="outline"
        className={`${actionButton} text-destructive hover:text-destructive`}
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

/** Answers tab: wipe the household's answers and open stats. */
export function ResetInvitationButton({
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
        variant="outline"
        className={`${actionButton} text-destructive hover:text-destructive`}
        onClick={() => setOpen(true)}
      >
        <RotateCcw aria-hidden />
        {t.reset}
      </Button>
      <ResetDialog
        open={open}
        onOpenChange={setOpen}
        id={id}
        displayName={displayName}
      />
    </>
  );
}
