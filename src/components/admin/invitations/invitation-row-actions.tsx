"use client";

import {
  ArrowDown,
  ArrowUp,
  FileDown,
  FolderInput,
  Link2,
  MoreHorizontal,
  Palette,
  Pencil,
  QrCode,
  RefreshCw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { setInvitationsGroup } from "@/app/admin/(panel)/zaproszenia/group-actions";
import { adminIconButton } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pl } from "@/content/pl";
import type { InvitationGroup } from "@/lib/admin/invitations";
import type { GroupColor } from "@/lib/validation/invitation-group";
import { copyText } from "./copy-button";
import { DeleteDialog, QrDialog, RegenerateDialog } from "./invitation-dialogs";
import { GroupDot } from "./group-colors";
import { SubgroupItems, type SubgroupOption } from "./subgroup-menu";
import { invitationPdfSrc, PDF_BGS, PDF_SIZES } from "./pdf-menu";

const t = pl.admin.invitations;

/** Group view extras: the tile's subgroup and its place. */
export type TileActions = {
  /** Null when the tile has no group, so no subgroups either. */
  subgroup: {
    options: SubgroupOption[];
    current: string | null;
    onPick: (id: string | null) => void;
    onCreate: (color: GroupColor) => void;
  } | null;
  /** Null while the list is filtered. */
  order: {
    first: boolean;
    last: boolean;
    onMove: (by: -1 | 1) => void;
  } | null;
};

/** Per-row "⋯" menu; dialogs render outside the menu so focus returns cleanly. */
export function InvitationRowActions({
  id,
  displayName,
  token,
  link,
  groups = [],
  groupId = null,
  tile,
}: {
  id: string;
  displayName: string;
  token: string;
  link: string;
  /** With groups, the menu can move the invitation to another group. */
  groups?: InvitationGroup[];
  groupId?: string | null;
  tile?: TileActions;
}) {
  const router = useRouter();
  const [moving, startMove] = useTransition();
  const NONE = "none";
  const moveTo = (value: string) => {
    const target = value === NONE ? null : value;
    if (target === groupId) return;
    const name = groups.find((x) => x.id === target)?.name ?? t.noGroup;
    startMove(async () => {
      let ok = false;
      try {
        ok = (await setInvitationsGroup([id], target)).ok;
      } catch {
        ok = false;
      }
      if (ok) {
        toast.success(t.groups.moved(1, name));
        router.refresh();
      } else toast.error(t.groups.moveFailed);
    });
  };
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
          {groups.length > 0 && (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger
                className="min-h-11 gap-2 md:min-h-8"
                disabled={moving}
              >
                <FolderInput
                  aria-hidden
                  className="size-4 text-muted-foreground"
                />
                {t.groups.moveTo}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="min-w-52">
                <DropdownMenuRadioGroup
                  value={groupId ?? NONE}
                  onValueChange={moveTo}
                >
                  {groups.map((x) => (
                    <DropdownMenuRadioItem
                      key={x.id}
                      value={x.id}
                      className="min-h-11 md:min-h-8"
                    >
                      <GroupDot color={x.color} />
                      {x.name}
                    </DropdownMenuRadioItem>
                  ))}
                  <DropdownMenuRadioItem
                    value={NONE}
                    className="min-h-11 md:min-h-8"
                  >
                    {t.noGroup}
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          )}
          {tile?.subgroup && (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="min-h-11 gap-2 md:min-h-8">
                <Palette aria-hidden className="size-4 text-muted-foreground" />
                {t.groups.subgroup}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="min-w-52">
                <SubgroupItems {...tile.subgroup} />
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          )}
          {tile?.order && (
            <>
              <DropdownMenuItem
                className="min-h-11 md:min-h-8"
                disabled={tile.order.first}
                onSelect={() => tile.order?.onMove(-1)}
              >
                <ArrowUp aria-hidden />
                {t.groups.tileEarlier}
              </DropdownMenuItem>
              <DropdownMenuItem
                className="min-h-11 md:min-h-8"
                disabled={tile.order.last}
                onSelect={() => tile.order?.onMove(1)}
              >
                <ArrowDown aria-hidden />
                {t.groups.tileLater}
              </DropdownMenuItem>
            </>
          )}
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
