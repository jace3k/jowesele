"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { adminControl, adminIconButton } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "cn";
import { pl } from "@/content/pl";
import type {
  InvitationGroup,
  InvitationQuery,
  SortKey,
  StatusFilter,
} from "@/lib/admin/invitations";
import { NO_GROUP } from "@/lib/validation/invitation-group";
import { GroupDot } from "./group-colors";

const t = pl.admin.invitations;

const statusOptions: StatusFilter[] = [
  "all",
  "awaiting",
  "notOpened",
  "opened",
  "attending",
  "declined",
];
const sortOptions: SortKey[] = [
  "name",
  "guests",
  "status",
  "opened",
  "created",
];

const ALL = "all";

/**
 * Search + filters, kept in the URL so the server renders the filtered list
 * and a filtered view can be bookmarked or shared between the two admins.
 */
export function InvitationFilters({
  query,
  events,
  groups,
}: {
  query: InvitationQuery;
  events: { id: string; name: string }[];
  groups: InvitationGroup[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(query.q);
  const lastPushed = useRef(query.q);

  const update = (patch: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === "" || value === ALL) params.delete(key);
      else params.set(key, value);
    }
    const qs = params.toString();
    startTransition(() =>
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }),
    );
  };

  // Debounced search: only push when the typed text actually changed.
  useEffect(() => {
    if (q.trim() === lastPushed.current) return;
    const id = setTimeout(() => {
      lastPushed.current = q.trim();
      update({ q: q.trim() });
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `update` reads fresh params each call
  }, [q]);

  const filtered =
    query.q !== "" || query.status !== "all" || query.event || query.group;

  return (
    <div
      role="search"
      aria-busy={pending}
      className={`grid gap-3 sm:grid-cols-2 lg:items-end ${
        groups.length > 0
          ? "lg:grid-cols-[minmax(0,1fr)_12rem_12rem_12rem_auto]"
          : "lg:grid-cols-[minmax(0,1fr)_14rem_14rem_auto]"
      }`}
    >
      <div className="grid content-start gap-1.5 sm:col-span-2 lg:col-span-1">
        <Label htmlFor="inv-search">{t.search}</Label>
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="inv-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.searchPlaceholder}
            className={`${adminControl} pl-9`}
            autoComplete="off"
          />
        </div>
      </div>

      <div className="grid content-start gap-1.5">
        <Label id="inv-status-label">{t.statusLabel}</Label>
        <Select
          value={query.status}
          onValueChange={(v) => update({ status: v })}
        >
          <SelectTrigger
            aria-labelledby="inv-status-label"
            className={`${adminControl} w-full`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((s) => (
              <SelectItem key={s} value={s} className="min-h-11 md:min-h-8">
                {t.filters[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid content-start gap-1.5">
        <Label id="inv-event-label">{t.eventLabel}</Label>
        <Select
          value={query.event ?? ALL}
          onValueChange={(v) => update({ event: v })}
        >
          <SelectTrigger
            aria-labelledby="inv-event-label"
            className={`${adminControl} w-full`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL} className="min-h-11 md:min-h-8">
              {t.allEvents}
            </SelectItem>
            {events.map((e) => (
              <SelectItem
                key={e.id}
                value={e.id}
                className="min-h-11 md:min-h-8"
              >
                {e.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {groups.length > 0 && (
        <div className="grid content-start gap-1.5">
          <Label id="inv-group-label">{t.groupLabel}</Label>
          <Select
            value={query.group ?? ALL}
            onValueChange={(v) => update({ group: v })}
          >
            <SelectTrigger
              aria-labelledby="inv-group-label"
              className={`${adminControl} w-full`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL} className="min-h-11 md:min-h-8">
                {t.allGroups}
              </SelectItem>
              {groups.map((x) => (
                <SelectItem
                  key={x.id}
                  value={x.id}
                  className="min-h-11 md:min-h-8"
                >
                  <GroupDot color={x.color} />
                  {x.name}
                </SelectItem>
              ))}
              <SelectItem value={NO_GROUP} className="min-h-11 md:min-h-8">
                {t.noGroup}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Column headers sort on desktop; phones get this select instead.
          The group view has its own order. */}
      <div
        className={cn(
          "grid content-start gap-1.5 md:hidden",
          query.view === "groups" && "hidden",
        )}
      >
        <Label id="inv-sort-label">{t.sortLabel}</Label>
        <Select
          value={`${query.sort}:${query.dir}`}
          onValueChange={(v) => {
            const [sort, dir] = v.split(":");
            update({
              sort: sort === "name" ? null : (sort ?? null),
              dir: dir === "asc" ? null : (dir ?? null),
            });
          }}
        >
          <SelectTrigger
            aria-labelledby="inv-sort-label"
            className={`${adminControl} w-full`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.flatMap((s) =>
              (["asc", "desc"] as const).map((d) => (
                <SelectItem
                  key={`${s}:${d}`}
                  value={`${s}:${d}`}
                  className="min-h-11"
                >
                  {t.columns[s]}, {d === "asc" ? t.sortAsc : t.sortDesc}
                </SelectItem>
              )),
            )}
          </SelectContent>
        </Select>
      </div>

      <Button
        type="button"
        variant="outline"
        size="icon"
        className={adminIconButton}
        disabled={!filtered}
        aria-label={t.clearFilters}
        title={t.clearFilters}
        onClick={() => {
          setQ("");
          lastPushed.current = "";
          update({ q: null, status: null, event: null, group: null });
        }}
      >
        <X aria-hidden />
      </Button>
    </div>
  );
}
