"use client";

import { ChevronDown, FileDown } from "lucide-react";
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

const t = pl.admin.invitations.pdf;

/** Printable-PDF URL for one invitation; `bg` picks the background. */
export const invitationPdfSrc = (id: string, bg: "wood" | "paper") =>
  `/admin/zaproszenia/${id}/pdf?bg=${bg}`;

/**
 * Bulk printable PDF of the invitations the list currently shows (same
 * filters and order, passed as `search`), one A5 page each.
 */
export function InvitationsPdfMenu({
  search,
  count,
}: {
  /** The list's current search params, without a leading "?". */
  search: string;
  count: number;
}) {
  const href = (bg: "wood" | "paper") =>
    `/admin/zaproszenia/pdf?${new URLSearchParams([
      ...new URLSearchParams(search),
      ["bg", bg],
    ])}`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="h-11 md:h-9"
          disabled={count === 0}
        >
          <FileDown aria-hidden />
          {t.menu}
          <ChevronDown aria-hidden className="opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-w-72">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span>{t.menuLabel}</span>
          <span className="text-xs font-normal text-muted-foreground">
            {t.hint(count)}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {(["wood", "paper"] as const).map((bg) => (
          <DropdownMenuItem key={bg} asChild className="min-h-11 md:min-h-8">
            <a href={href(bg)} download>
              <FileDown aria-hidden />
              {t[bg]}
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Single-invitation PDF downloads (edit page). */
export function InvitationPdfButtons({ id }: { id: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild variant="outline" className="h-11 md:h-9">
        <a href={invitationPdfSrc(id, "wood")} download>
          <FileDown aria-hidden />
          {t.singleWood}
        </a>
      </Button>
      <Button asChild variant="outline" className="h-11 md:h-9">
        <a href={invitationPdfSrc(id, "paper")} download>
          <FileDown aria-hidden />
          {t.singlePaper}
        </a>
      </Button>
    </div>
  );
}
