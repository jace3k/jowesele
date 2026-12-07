"use client";

import { ChevronDown, FileArchive } from "lucide-react";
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

const t = pl.admin.photos;

/** Downloads of all originals as a streamed ZIP. */
export function ZipMenu({ disabled }: { disabled: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <Button variant="outline" className={adminButton}>
          <FileArchive aria-hidden />
          {t.zip}
          <ChevronDown aria-hidden className="opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-w-72">
        <DropdownMenuItem asChild className="min-h-11 md:min-h-8">
          <a href="/admin/zdjecia/zip?scope=visible" download>
            {t.zipVisible}
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="min-h-11 md:min-h-8">
          <a href="/admin/zdjecia/zip?scope=all" download>
            {t.zipAll}
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          {t.zipHint}
        </DropdownMenuLabel>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
