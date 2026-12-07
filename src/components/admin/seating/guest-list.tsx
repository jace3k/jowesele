"use client";

import { GripVertical, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "cn";
import { Input } from "@/components/ui/input";
import { pl } from "@/content/pl";
import type { SeatingGuest } from "@/lib/admin/seating";
import { foldText } from "@/lib/text";

const t = pl.admin.tables;

export const fullName = (g: Pick<SeatingGuest, "firstName" | "lastName">) =>
  [g.firstName, g.lastName].filter(Boolean).join(" ");

/** Unseated guests, grouped by invitation so households stay together. */
export function GuestList({
  guests,
  pickedId,
  onPointerDown,
  onPick,
}: {
  guests: SeatingGuest[];
  pickedId: string | null;
  /** Starts a drag; a press without movement is reported as a pick. */
  onPointerDown: (e: React.PointerEvent, guest: SeatingGuest) => void;
  /** Keyboard pick (tap-to-seat). */
  onPick: (guest: SeatingGuest) => void;
}) {
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const terms = foldText(q).split(/\s+/).filter(Boolean);
    const map = new Map<string, { name: string; guests: SeatingGuest[] }>();
    for (const g of guests) {
      const hay = foldText(`${fullName(g)} ${g.invitationName}`);
      if (terms.some((term) => !hay.includes(term))) continue;
      const group = map.get(g.invitationId) ?? {
        name: g.invitationName,
        guests: [],
      };
      group.guests.push(g);
      map.set(g.invitationId, group);
    }
    return [...map.values()];
  }, [guests, q]);

  return (
    <section
      aria-labelledby="unseated-heading"
      className="flex min-h-0 flex-col gap-3"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="unseated-heading" className="font-medium">
          {t.unseated}
        </h2>
        <span className="text-sm text-muted-foreground tabular-nums">
          {guests.length}
        </span>
      </div>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.search}
          aria-label={t.search}
          className="min-h-11 pl-9"
        />
      </div>
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 lg:max-h-[calc(70vh-6rem)]">
        {guests.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {t.noUnseated}
          </p>
        ) : groups.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {t.noResults}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {groups.map((group) => (
              <li key={group.name + group.guests[0]!.id}>
                <p className="mb-1 truncate text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {group.name}
                </p>
                <ul className="flex flex-col gap-1">
                  {group.guests.map((g) => (
                    <li key={g.id}>
                      <button
                        type="button"
                        aria-pressed={pickedId === g.id}
                        onPointerDown={(e) => onPointerDown(e, g)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onPick(g);
                          }
                        }}
                        className={cn(
                          "flex min-h-11 w-full touch-none items-center gap-2 rounded-md border bg-card px-2 text-left text-sm transition-colors select-none hover:bg-muted",
                          pickedId === g.id &&
                            "border-primary bg-primary/10 ring-2 ring-primary/30",
                        )}
                      >
                        <GripVertical
                          aria-hidden
                          className="size-4 shrink-0 text-muted-foreground"
                        />
                        <span className="min-w-0 flex-1 truncate">
                          {fullName(g)}
                        </span>
                        <StatusDot status={g.status} />
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function StatusDot({ status }: { status: SeatingGuest["status"] }) {
  const label =
    status === "attending"
      ? t.attending
      : status === "declined"
        ? t.declined
        : t.pending;
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
        status === "attending" && "bg-primary/10 text-foreground",
        status === "pending" && "bg-muted text-muted-foreground",
        status === "declined" && "bg-warning-soft text-warning",
      )}
    >
      {label}
    </span>
  );
}
