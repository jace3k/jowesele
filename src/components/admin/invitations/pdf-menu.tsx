"use client";

import { ChevronDown, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pl } from "@/content/pl";

const t = pl.admin.invitations.pdf;

export type PdfBg = "wood" | "paper";
export type PdfSize = "a5" | "a6";
export const PDF_SIZES: PdfSize[] = ["a5", "a6"];
export const PDF_BGS: PdfBg[] = ["wood", "paper"];

/** Printable-PDF URL for one invitation. */
export const invitationPdfSrc = (id: string, size: PdfSize, bg: PdfBg) =>
  `/admin/zaproszenia/${id}/pdf?size=${size}&bg=${bg}`;

/**
 * Bulk printable PDF of the invitations the list currently shows (same
 * filters and order, passed as `search`), one page each, A5 or A6.
 */
export function InvitationsPdfMenu({
  search,
  count,
}: {
  /** The list's current search params, without a leading "?". */
  search: string;
  count: number;
}) {
  const href = (size: PdfSize, bg: PdfBg) =>
    `/admin/zaproszenia/pdf?${new URLSearchParams([
      ...new URLSearchParams(search),
      ["size", size],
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
      <DropdownMenuContent align="end" className="max-w-80">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span>{t.menuLabel}</span>
          <span className="text-xs font-normal text-muted-foreground">
            {t.hint(count)}
          </span>
        </DropdownMenuLabel>
        {PDF_SIZES.map((size) => (
          <DropdownMenuGroup key={size}>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
              {t.sizes[size]}
            </DropdownMenuLabel>
            {PDF_BGS.map((bg) => (
              <DropdownMenuItem
                key={bg}
                asChild
                className="min-h-11 md:min-h-8"
              >
                <a href={href(size, bg)} download>
                  <FileDown aria-hidden />
                  {t[bg]}
                </a>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Single-invitation PDF downloads (edit page): one row per size. */
export function InvitationPdfButtons({ id }: { id: string }) {
  return (
    <div className="flex flex-col gap-2">
      {PDF_SIZES.map((size) => (
        <div key={size} className="flex flex-wrap gap-2">
          {PDF_BGS.map((bg) => (
            <Button key={bg} asChild variant="outline" className="h-11 md:h-9">
              <a href={invitationPdfSrc(id, size, bg)} download>
                <FileDown aria-hidden />
                {t.item(size, bg)}
              </a>
            </Button>
          ))}
        </div>
      ))}
    </div>
  );
}
