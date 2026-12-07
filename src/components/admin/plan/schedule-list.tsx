"use client";

import {
  CalendarPlus,
  EyeOff,
  Lock,
  MapPin,
  MoreVertical,
  MoveVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteScheduleItem } from "@/app/admin/(panel)/plan/actions";
import { adminButton, adminIconButton } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pl } from "@/content/pl";
import { formatDayMonth, formatTime, warsawIsoDay } from "@/lib/dates";
import type { AdminPlanEvent, AdminPlanItem } from "@/lib/schedule/admin";
import { ConfirmDialog } from "./confirm-dialog";
import { ScheduleItemDialog, type CrewOption } from "./schedule-item-dialog";
import { ShiftDialog } from "./shift-dialog";

const t = pl.admin.plan;

/** One event's steps: list, add, edit, shift, delete. */
export function ScheduleList({
  event,
  crew,
}: {
  event: AdminPlanEvent;
  crew: CrewOption[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<AdminPlanItem | "new" | null>(null);
  const [shifting, setShifting] = useState<AdminPlanItem | null>(null);
  const [deleting, setDeleting] = useState<AdminPlanItem | null>(null);
  const eventDay = warsawIsoDay(event.startsAt);

  return (
    <section className="rounded-xl border bg-card shadow-xs">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 md:px-5">
        <div>
          <h2 className="text-base font-semibold">{event.name}</h2>
          <p className="text-sm text-muted-foreground">
            {formatDayMonth(event.startsAt)} · {t.steps(event.items.length)}
          </p>
        </div>
        <Button className={adminButton} onClick={() => setEditing("new")}>
          <CalendarPlus aria-hidden />
          {t.add}
        </Button>
      </header>

      {event.items.length === 0 ? (
        <div className="px-4 py-10 text-center md:px-5">
          <p className="font-medium">{t.emptyTitle}</p>
          <p className="text-sm text-muted-foreground">{t.emptyBody}</p>
        </div>
      ) : (
        <ol className="divide-y">
          {event.items.map((item) => {
            const otherDay = warsawIsoDay(item.startsAt) !== eventDay;
            return (
              <li
                key={item.id}
                className="flex items-start gap-3 px-4 py-3 md:gap-5 md:px-5"
              >
                <div className="w-14 shrink-0 pt-0.5 md:w-16">
                  <p className="font-display text-xl leading-tight font-semibold tabular-nums">
                    {formatTime(item.startsAt)}
                  </p>
                  {otherDay && (
                    <p className="text-xs text-muted-foreground">
                      {formatDayMonth(item.startsAt)}
                    </p>
                  )}
                </div>
                <div className="grid min-w-0 flex-1 gap-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <button
                      type="button"
                      className="min-h-11 text-left font-medium underline-offset-4 hover:underline focus-visible:underline md:min-h-0"
                      onClick={() => setEditing(item)}
                    >
                      {item.title}
                    </button>
                    {!item.visibleToGuests && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                        <EyeOff aria-hidden className="size-3.5" />
                        {t.hidden}
                      </span>
                    )}
                    {item.privateNote && (
                      <span
                        className="inline-flex items-center text-muted-foreground"
                        title={t.hasNote}
                      >
                        <Lock aria-hidden className="size-3.5" />
                        <span className="sr-only">{t.hasNote}</span>
                      </span>
                    )}
                  </p>
                  {item.location && (
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin aria-hidden className="size-3.5 shrink-0" />
                      {item.location}
                    </p>
                  )}
                  {item.crew.length > 0 && (
                    <ul className="flex flex-wrap gap-1.5">
                      {item.crew.map((c) => (
                        <li
                          key={c.id}
                          className="rounded-md border px-1.5 py-0.5 text-xs"
                        >
                          {c.name}
                          <span className="text-muted-foreground">
                            {" "}
                            · {c.role}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={adminIconButton}
                      aria-label={`${t.actions}: ${item.title}`}
                    >
                      <MoreVertical aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      className="min-h-11 md:min-h-8"
                      onSelect={() => setEditing(item)}
                    >
                      <Pencil aria-hidden />
                      {t.edit}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="min-h-11 md:min-h-8"
                      onSelect={() => setShifting(item)}
                    >
                      <MoveVertical aria-hidden />
                      {t.shift}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      className="min-h-11 md:min-h-8"
                      onSelect={() => setDeleting(item)}
                    >
                      <Trash2 aria-hidden />
                      {t.delete}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })}
        </ol>
      )}

      {editing && (
        <ScheduleItemDialog
          key={editing === "new" ? "new" : editing.id}
          eventId={event.id}
          defaultStart={event.startsAt}
          item={editing === "new" ? null : editing}
          crew={crew}
          onClose={() => setEditing(null)}
        />
      )}
      {shifting && (
        <ShiftDialog
          key={shifting.id}
          item={shifting}
          laterCount={
            event.items.length -
            1 -
            event.items.findIndex((i) => i.id === shifting.id)
          }
          onClose={() => setShifting(null)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t.deleteTitle}
        body={deleting ? t.deleteBody(deleting.title) : ""}
        confirm={t.deleteConfirm}
        destructive
        onConfirm={async () => {
          if (!deleting) return false;
          const res = await deleteScheduleItem(deleting.id);
          if (res.ok) router.refresh();
          return res.ok;
        }}
      />
    </section>
  );
}
