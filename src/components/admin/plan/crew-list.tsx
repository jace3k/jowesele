"use client";

import {
  MoreVertical,
  Pencil,
  Phone,
  RefreshCw,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  deleteCrewMember,
  regenerateCrewToken,
} from "@/app/admin/(panel)/plan/actions";
import { adminButton, adminIconButton } from "@/components/admin/controls";
import { CopyButton } from "@/components/admin/invitations/copy-button";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pl } from "@/content/pl";
import type { AdminCrewRow } from "@/lib/schedule/admin";
import { ConfirmDialog } from "./confirm-dialog";
import { CrewDialog } from "./crew-dialog";

const t = pl.admin.crew;

/** Helpers with their personal plan links. */
export function CrewList({
  crew,
  appUrl,
}: {
  crew: AdminCrewRow[];
  appUrl: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<AdminCrewRow | "new" | null>(null);
  const [relinking, setRelinking] = useState<AdminCrewRow | null>(null);
  const [deleting, setDeleting] = useState<AdminCrewRow | null>(null);
  const link = (token: string) => `${appUrl}/ekipa/${token}`;

  return (
    <section className="rounded-xl border bg-card shadow-xs">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 md:px-5">
        <div className="max-w-prose">
          <h2 className="text-base font-semibold">{pl.admin.plan.crewTab}</h2>
          <p className="text-sm text-muted-foreground">{t.description}</p>
        </div>
        <Button className={adminButton} onClick={() => setEditing("new")}>
          <UserPlus aria-hidden />
          {t.add}
        </Button>
      </header>

      {crew.length === 0 ? (
        <div className="px-4 py-10 text-center md:px-5">
          <p className="font-medium">{t.emptyTitle}</p>
          <p className="text-sm text-muted-foreground">{t.emptyBody}</p>
        </div>
      ) : (
        <ul className="divide-y">
          {crew.map((c) => (
            <li
              key={c.id}
              className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center md:px-5"
            >
              <div className="grid min-w-0 flex-1 gap-0.5">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <button
                    type="button"
                    className="min-h-11 text-left font-medium underline-offset-4 hover:underline focus-visible:underline sm:min-h-0"
                    onClick={() => setEditing(c)}
                  >
                    {c.name}
                  </button>
                  <span className="text-muted-foreground">{c.role}</span>
                  {c.showAsContact && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      {t.contactBadge}
                    </span>
                  )}
                </p>
                <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                  {c.phone && (
                    <a
                      href={`tel:${c.phone.replace(/\s+/g, "")}`}
                      className="inline-flex min-h-11 items-center gap-1 underline-offset-4 hover:underline sm:min-h-0"
                    >
                      <Phone aria-hidden className="size-3.5" />
                      {c.phone}
                    </a>
                  )}
                  <span className="inline-flex items-center">
                    {t.steps(c.itemCount)}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <CopyButton
                  value={link(c.token)}
                  label={t.copyLink}
                  className={adminButton}
                />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={adminIconButton}
                      aria-label={`${t.actions}: ${c.name}`}
                    >
                      <MoreVertical aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      className="min-h-11 md:min-h-8"
                      onSelect={() => setEditing(c)}
                    >
                      <Pencil aria-hidden />
                      {t.edit}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="min-h-11 md:min-h-8"
                      onSelect={() => setRelinking(c)}
                    >
                      <RefreshCw aria-hidden />
                      {t.newLink}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      className="min-h-11 md:min-h-8"
                      onSelect={() => setDeleting(c)}
                    >
                      <Trash2 aria-hidden />
                      {t.delete}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <CrewDialog
          key={editing === "new" ? "new" : editing.id}
          member={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={relinking !== null}
        onOpenChange={(open) => !open && setRelinking(null)}
        title={t.newLinkTitle}
        body={relinking ? t.newLinkBody(relinking.name) : ""}
        confirm={t.newLinkConfirm}
        onConfirm={async () => {
          if (!relinking) return false;
          const res = await regenerateCrewToken(relinking.id);
          if (res.ok) {
            toast.success(t.newLinkDone);
            router.refresh();
          }
          return res.ok;
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t.deleteTitle}
        body={deleting ? t.deleteBody(deleting.name) : ""}
        confirm={t.deleteConfirm}
        destructive
        onConfirm={async () => {
          if (!deleting) return false;
          const res = await deleteCrewMember(deleting.id);
          if (res.ok) router.refresh();
          return res.ok;
        }}
      />
    </section>
  );
}
