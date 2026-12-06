"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pl } from "@/content/pl";
import {
  ADMIN_THEME_COOKIE,
  ADMIN_THEMES,
  type AdminTheme,
  parseAdminTheme,
} from "@/lib/admin-theme";

const icons = { system: Monitor, light: Sun, dark: Moon } as const;

/**
 * Light / dark / system switch for the admin panel. Flips the shell's
 * data-admin-theme attribute at once (the CSS keys off it), stores the choice
 * in a cookie for server rendering, then refreshes so the theme-color meta
 * follows.
 */
export function ThemeMenu({
  initial,
  className,
}: {
  initial: AdminTheme;
  className?: string;
}) {
  const router = useRouter();
  const [theme, setTheme] = useState(initial);
  const Icon = icons[theme];

  function choose(value: string) {
    const next = parseAdminTheme(value);
    setTheme(next);
    document
      .querySelector("[data-admin-shell]")
      ?.setAttribute("data-admin-theme", next);
    document.cookie = `${ADMIN_THEME_COOKIE}=${next}; path=/admin; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("size-11 md:size-8", className)}
          aria-label={`${pl.admin.theme.label}: ${pl.admin.theme[theme]}`}
        >
          <Icon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuLabel className="text-muted-foreground">
          {pl.admin.theme.label}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={theme} onValueChange={choose}>
          {ADMIN_THEMES.map((value) => {
            const ItemIcon = icons[value];
            return (
              <DropdownMenuRadioItem
                key={value}
                value={value}
                className="min-h-11 text-base md:min-h-9 md:text-sm"
              >
                <ItemIcon aria-hidden />
                {pl.admin.theme[value]}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
