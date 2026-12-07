"use client";

import { Baby, Search, SearchX, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { setEventInvitations } from "@/app/admin/(panel)/wydarzenia/actions";
import { adminButton, adminControl } from "@/components/admin/controls";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { pl } from "@/content/pl";
import type { EventInvitationRow } from "@/lib/admin/events";
import { foldText } from "@/lib/text";
import { cn } from "cn";

const t = pl.admin.events.guests;

type Filter = keyof typeof t.filters;

const statusTone = {
  attending: "bg-success",
  declined: "bg-destructive",
  pending: "bg-muted-foreground/40",
} as const;

function GuestChips({ row }: { row: EventInvitationRow }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
      {row.guests.map((g) => (
        <li key={g.id} className="inline-flex items-center gap-1.5">
          {row.invited && (
            <span
              aria-hidden
              className={cn(
                "size-2 shrink-0 rounded-full",
                statusTone[g.status],
              )}
            />
          )}
          <span className={row.invited ? "" : "text-muted-foreground"}>
            {g.name}
          </span>
          {g.isChild && (
            <Baby
              aria-label={t.child}
              className="size-3.5 text-muted-foreground"
            />
          )}
          {g.isPlusOne && (
            <UserPlus
              aria-label={t.plusOne}
              className="size-3.5 text-muted-foreground"
            />
          )}
          {row.invited && (
            <span className="sr-only">: {t.status[g.status]}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** The event's guest tab: which invitations it covers, with their answers. */
export function EventInvitations({
  eventId,
  invitations,
}: {
  eventId: string;
  invitations: EventInvitationRow[];
}) {
  const router = useRouter();
  const uid = useId();
  const [invited, setInvited] = useState(
    () => new Set(invitations.filter((i) => i.invited).map((i) => i.id)),
  );
  const invitedRef = useRef(invited);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  /** Un-inviting households that already answered waits for a confirmation. */
  const [confirm, setConfirm] = useState<{
    next: Set<string>;
    names: string[];
  } | null>(null);
  // Saves run one at a time, in order; each sends the whole set.
  const chain = useRef(Promise.resolve());

  const byId = new Map(invitations.map((i) => [i.id, i]));

  const commit = (next: Set<string>) => {
    const previous = invitedRef.current;
    invitedRef.current = next;
    setInvited(next);
    chain.current = chain.current.then(async () => {
      let ok = false;
      try {
        const res = await setEventInvitations(eventId, {
          invitationIds: [...next],
        });
        ok = res.ok;
      } catch {
        ok = false;
      }
      if (!ok) {
        toast.error(t.saveFailed);
        if (invitedRef.current === next) {
          invitedRef.current = previous;
          setInvited(previous);
        }
        return;
      }
      toast.success(pl.admin.autosave.saved);
      router.refresh();
    });
  };

  /** Applies `next`, asking first when it drops answers to this event. */
  const change = (next: Set<string>) => {
    const losing = [...invitedRef.current].filter(
      (id) => !next.has(id) && byId.get(id)?.answered,
    );
    if (losing.length > 0) {
      setConfirm({
        next,
        names: losing.map((id) => byId.get(id)?.displayName ?? ""),
      });
      return;
    }
    commit(next);
  };

  const terms = foldText(q).split(/\s+/).filter(Boolean);
  const visible = invitations.filter((row) => {
    if (terms.some((term) => !row.searchText.includes(term))) return false;
    if (filter === "invited") return invited.has(row.id);
    if (filter === "notInvited") return !invited.has(row.id);
    return true;
  });

  const toggle = (id: string, on: boolean) => {
    const next = new Set(invitedRef.current);
    if (on) next.add(id);
    else next.delete(id);
    change(next);
  };
  const setVisible = (on: boolean) => {
    const next = new Set(invitedRef.current);
    for (const row of visible) {
      if (on) next.add(row.id);
      else next.delete(row.id);
    }
    change(next);
  };

  const allVisibleInvited = visible.every((r) => invited.has(r.id));
  const noneVisibleInvited = visible.every((r) => !invited.has(r.id));

  return (
    <section className="rounded-xl border bg-card shadow-xs">
      <header className="flex flex-wrap items-end justify-between gap-2 border-b px-4 py-3 md:px-5">
        <div>
          <h2 className="text-base font-semibold">{t.title}</h2>
          <p className="max-w-prose text-sm text-muted-foreground">{t.hint}</p>
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">
          {pl.admin.events.invitedOf(invited.size, invitations.length)}
        </p>
      </header>

      {invitations.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
          <p className="text-muted-foreground">{t.noInvitations}</p>
          <Button asChild variant="outline" className={adminButton}>
            <Link href="/admin/zaproszenia/nowe">
              {pl.admin.invitations.add}
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 border-b px-4 py-3 md:flex-row md:items-center md:px-5">
            <div className="relative md:max-w-xs md:flex-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                aria-label={t.search}
                placeholder={t.search}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className={cn(adminControl, "pl-9")}
              />
            </div>
            <div
              role="radiogroup"
              aria-label={t.filterLabel}
              className="flex rounded-lg border bg-muted/50 p-0.5"
            >
              {(Object.keys(t.filters) as Filter[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={filter === key}
                  onClick={() => setFilter(key)}
                  className={cn(
                    "min-h-10 flex-1 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors md:min-h-8",
                    filter === key && "bg-background text-foreground shadow-xs",
                  )}
                >
                  {t.filters[key]}
                </button>
              ))}
            </div>
            <div className="flex gap-2 md:ml-auto">
              <Button
                type="button"
                variant="outline"
                className={cn(adminButton, "flex-1 md:flex-none")}
                disabled={visible.length === 0 || allVisibleInvited}
                onClick={() => setVisible(true)}
              >
                {t.inviteAll}
              </Button>
              <Button
                type="button"
                variant="outline"
                className={cn(adminButton, "flex-1 md:flex-none")}
                disabled={visible.length === 0 || noneVisibleInvited}
                onClick={() => setVisible(false)}
              >
                {t.removeAll}
              </Button>
            </div>
          </div>

          <p
            aria-live="polite"
            className="px-4 pt-3 text-sm text-muted-foreground md:px-5"
          >
            {t.results(visible.length, invitations.length)}
          </p>

          {visible.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-muted-foreground">
              <SearchX aria-hidden className="size-6" />
              <p>{t.noResults}</p>
            </div>
          ) : (
            <ul className="divide-y">
              {visible.map((row) => {
                const id = `${uid}${row.id}`;
                const on = invited.has(row.id);
                return (
                  <li
                    key={row.id}
                    className="flex items-start gap-3 px-4 py-3 md:px-5"
                  >
                    {/* The label stretches the tap target to 44px. */}
                    <label
                      htmlFor={id}
                      className="-m-3 flex size-11 shrink-0 cursor-pointer items-center justify-center md:-m-2.5 md:size-10"
                    >
                      <Checkbox
                        id={id}
                        checked={on}
                        onCheckedChange={(v) => toggle(row.id, v === true)}
                        aria-label={t.toggle(row.displayName)}
                      />
                    </label>
                    <div className="grid min-w-0 flex-1 gap-1">
                      <Link
                        href={`/admin/zaproszenia/${row.id}`}
                        className={cn(
                          "w-fit font-medium underline-offset-4 hover:underline focus-visible:underline",
                          !on && "text-muted-foreground",
                        )}
                      >
                        {row.displayName}
                      </Link>
                      <GuestChips row={{ ...row, invited: on }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <AlertDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.removeTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm && t.removeBody(confirm.names.join(", "))}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={adminButton}>
              {pl.common.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className={adminButton}
              onClick={() => {
                if (confirm) commit(confirm.next);
                setConfirm(null);
              }}
            >
              {t.removeConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
