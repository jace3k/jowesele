"use client";

import { ChevronsUpDown, ExternalLink, Heart, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { pl } from "@/content/pl";
import { authClient } from "@/lib/auth/client";
import { adminNav, isActiveHref } from "./nav";

export type AdminUser = { name: string; email: string };

// Taller rows on touch screens (≥ 44px), the compact shadcn height on desktop.
const rowClass = "h-11 text-base md:h-9 md:text-sm";

function Brand() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          size="lg"
          tooltip={pl.admin.title}
          className="hover:bg-transparent active:bg-transparent"
        >
          <Link href="/admin">
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
            >
              <Heart className="size-4" />
            </span>
            <span className="grid min-w-0 flex-1 text-left leading-tight">
              <span className="truncate font-display text-lg font-semibold">
                {pl.admin.title}
              </span>
              <span className="truncate text-xs text-sidebar-foreground/70">
                {pl.admin.subtitle}
              </span>
            </span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

/**
 * Tracks whether a scroll container has hidden content above / below, so the
 * edges can fade out and hint that the list continues.
 */
function useScrollEdges<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [edges, setEdges] = useState({ top: false, bottom: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const top = el.scrollTop > 1;
      const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 1;
      setEdges((prev) =>
        prev.top === top && prev.bottom === bottom ? prev : { top, bottom },
      );
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);
  return [ref, edges] as const;
}

const FADE = "2.5rem";

function initials(user: AdminUser) {
  const source = user.name.trim() || user.email;
  return source
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

function AccountMenu({ user }: { user: AdminUser }) {
  const router = useRouter();
  const { isMobile } = useSidebar();
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="aria-expanded:bg-sidebar-accent aria-expanded:text-sidebar-accent-foreground"
            >
              <Avatar className="size-8 rounded-lg">
                <AvatarFallback className="rounded-lg bg-sidebar-primary/15 text-xs font-medium">
                  {initials(user)}
                </AvatarFallback>
              </Avatar>
              <span className="grid min-w-0 flex-1 text-left leading-tight">
                <span className="truncate text-sm font-medium">
                  {user.name || user.email}
                </span>
                <span className="truncate text-xs text-sidebar-foreground/70">
                  {user.email}
                </span>
              </span>
              <ChevronsUpDown className="ml-auto opacity-60" aria-hidden />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side={isMobile ? "top" : "right"}
            align="end"
            className="min-w-56"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-muted-foreground">
                {pl.admin.account}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild className="min-h-11 md:min-h-9">
                <a href="/" target="_blank" rel="noreferrer">
                  <ExternalLink aria-hidden />
                  {pl.admin.guestSite}
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="min-h-11 md:min-h-9"
                onSelect={async () => {
                  await authClient.signOut();
                  router.replace("/admin/login");
                }}
              >
                <LogOut aria-hidden />
                {pl.admin.logout}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

export function AdminSidebar({ user }: { user: AdminUser }) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile, state } = useSidebar();
  const [scrollRef, scroll] = useScrollEdges<HTMLDivElement>();
  const mask = `linear-gradient(to bottom, transparent, black ${
    scroll.top ? FADE : "0px"
  }, black calc(100% - ${scroll.bottom ? FADE : "0px"}), transparent)`;
  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <Brand />
      </SidebarHeader>

      <SidebarContent
        ref={scrollRef}
        style={
          (scroll.top || scroll.bottom) && (isMobile || state === "expanded")
            ? { maskImage: mask, WebkitMaskImage: mask }
            : undefined
        }
      >
        <nav aria-label={pl.admin.navLabel}>
          {adminNav.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5">
                  {group.items.map(({ href, label, icon: Icon }) => {
                    const active = isActiveHref(pathname, href);
                    return (
                      <SidebarMenuItem key={href}>
                        <SidebarMenuButton
                          asChild
                          isActive={active || undefined}
                          tooltip={label}
                          className={rowClass}
                        >
                          <Link
                            href={href}
                            aria-current={active ? "page" : undefined}
                            onClick={() => isMobile && setOpenMobile(false)}
                          >
                            <Icon aria-hidden />
                            <span>{label}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>

      <SidebarFooter>
        <AccountMenu user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
