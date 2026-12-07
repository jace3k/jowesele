"use client";

import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  MapPin,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  deleteAccommodation,
  moveAccommodation,
} from "@/app/admin/(panel)/noclegi/actions";
import { adminButton, adminIconButton } from "@/components/admin/controls";
import { ConfirmDialog } from "@/components/admin/plan/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pl } from "@/content/pl";
import type { AdminPlace } from "@/lib/admin/accommodation";
import { PlaceDialog } from "./place-dialog";

const t = pl.admin.accommodation.places;
const km = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 1 });

/** The couple's places to stay, in the order guests see them. */
export function PlaceList({ places }: { places: AdminPlace[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<AdminPlace | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminPlace | null>(null);
  const [moving, startMove] = useTransition();

  const move = (id: string, direction: "up" | "down") =>
    startMove(async () => {
      const res = await moveAccommodation({ id, direction }).catch(() => ({
        ok: false,
      }));
      if (res.ok) router.refresh();
      else toast.error(pl.admin.plan.actionFailed);
    });

  return (
    <section className="rounded-xl border bg-card shadow-xs">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 md:px-5">
        <div className="max-w-prose">
          <h2 className="text-base font-semibold">{t.title}</h2>
          <p className="text-sm text-muted-foreground">{t.description}</p>
        </div>
        <Button className={adminButton} onClick={() => setEditing("new")}>
          <Plus aria-hidden />
          {t.add}
        </Button>
      </header>

      {places.length === 0 ? (
        <div className="px-4 py-10 text-center md:px-5">
          <p className="font-medium">{t.emptyTitle}</p>
          <p className="text-sm text-muted-foreground">{t.emptyBody}</p>
        </div>
      ) : (
        <ul className="divide-y" aria-busy={moving}>
          {places.map((p, i) => (
            <li
              key={p.id}
              className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-start md:px-5"
            >
              <div className="grid min-w-0 flex-1 gap-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <button
                    type="button"
                    className="min-h-11 text-left font-medium underline-offset-4 hover:underline focus-visible:underline sm:min-h-0"
                    onClick={() => setEditing(p)}
                  >
                    {p.name}
                  </button>
                  {p.capacity !== null && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      {t.capacity(p.capacity)}
                    </span>
                  )}
                  <span className="text-sm text-muted-foreground">
                    {t.assigned(p.households)}
                  </span>
                </p>
                {(p.address || p.distanceKm !== null) && (
                  <p className="flex items-start gap-1 text-sm text-muted-foreground">
                    <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                    <span>
                      {[
                        p.address,
                        p.distanceKm !== null &&
                          t.distance(km.format(p.distanceKm)),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </p>
                )}
                <p className="flex flex-wrap gap-x-4 text-sm text-muted-foreground">
                  {p.phone && (
                    <a
                      href={`tel:${p.phone.replace(/\s+/g, "")}`}
                      className="inline-flex min-h-11 items-center gap-1 underline-offset-4 hover:underline sm:min-h-0"
                    >
                      <Phone aria-hidden className="size-3.5" />
                      {p.phone}
                    </a>
                  )}
                  {p.url && (
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 underline-offset-4 hover:underline sm:min-h-0"
                    >
                      <ExternalLink aria-hidden className="size-3.5" />
                      {t.website}
                    </a>
                  )}
                  {p.discountCode && (
                    <span className="inline-flex min-h-11 items-center font-mono sm:min-h-0">
                      {t.code(p.discountCode)}
                    </span>
                  )}
                </p>
                {p.notes && (
                  <p className="text-sm whitespace-pre-line">{p.notes}</p>
                )}
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={adminIconButton}
                    aria-label={`${t.actions}: ${p.name}`}
                  >
                    <MoreVertical aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    className="min-h-11 md:min-h-8"
                    onSelect={() => setEditing(p)}
                  >
                    <Pencil aria-hidden />
                    {t.edit}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="min-h-11 md:min-h-8"
                    disabled={i === 0 || moving}
                    onSelect={() => move(p.id, "up")}
                  >
                    <ArrowUp aria-hidden />
                    {t.moveUp}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="min-h-11 md:min-h-8"
                    disabled={i === places.length - 1 || moving}
                    onSelect={() => move(p.id, "down")}
                  >
                    <ArrowDown aria-hidden />
                    {t.moveDown}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    className="min-h-11 md:min-h-8"
                    onSelect={() => setDeleting(p)}
                  >
                    <Trash2 aria-hidden />
                    {t.delete}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <PlaceDialog
          key={editing === "new" ? "new" : editing.id}
          place={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t.deleteTitle}
        body={deleting ? t.deleteBody(deleting.name, deleting.households) : ""}
        confirm={t.deleteConfirm}
        destructive
        onConfirm={async () => {
          if (!deleting) return false;
          const res = await deleteAccommodation(deleting.id);
          if (res.ok) router.refresh();
          return res.ok;
        }}
      />
    </section>
  );
}
