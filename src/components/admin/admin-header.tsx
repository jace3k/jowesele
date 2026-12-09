"use client";

import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { pl } from "@/content/pl";
import type { AdminTheme } from "@/lib/admin-theme";
import { findNavItem } from "./nav";
import { ThemeMenu } from "./theme-menu";

/** Sticky top bar of the admin inset: menu toggle, breadcrumb, theme, guest-site link. */
export function AdminHeader({ theme }: { theme: AdminTheme }) {
  const pathname = usePathname();
  const current = findNavItem(pathname);
  const isDashboard = current?.item.href === "/admin";

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur-sm md:rounded-t-xl md:px-4">
      <SidebarTrigger className="size-11 md:size-8" />
      <Separator
        orientation="vertical"
        className="mr-1 data-vertical:h-5 data-vertical:self-center"
      />
      <Breadcrumb aria-label={pl.admin.breadcrumbLabel} className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          {!isDashboard && current && (
            <>
              <BreadcrumbItem className="hidden sm:inline-flex">
                <BreadcrumbLink asChild>
                  <Link href="/admin">{pl.admin.title}</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden sm:block" />
              <BreadcrumbItem className="hidden text-muted-foreground md:inline-flex">
                {current.group.label}
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
            </>
          )}
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="truncate font-medium">
              {current?.item.label ?? pl.admin.title}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <ThemeMenu initial={theme} className="ml-auto" />
      <Button
        asChild
        variant="outline"
        size="sm"
        className="min-h-11 md:min-h-8"
      >
        <a href="/" target="_blank" rel="noreferrer">
          <ExternalLink aria-hidden />
          <span className="hidden sm:inline">{pl.admin.guestSite}</span>
          <span className="sr-only sm:hidden">{pl.admin.guestSite}</span>
        </a>
      </Button>
    </header>
  );
}
