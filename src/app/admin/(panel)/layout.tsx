import type { Viewport } from "next";
import { cookies } from "next/headers";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { pl } from "@/content/pl";
import {
  ADMIN_THEME_COLOR,
  ADMIN_THEME_COOKIE,
  parseAdminTheme,
} from "@/lib/admin-theme";
import { requireAdmin } from "@/lib/auth/session";

export async function generateViewport(): Promise<Viewport> {
  const theme = parseAdminTheme(
    (await cookies()).get(ADMIN_THEME_COOKIE)?.value,
  );
  if (theme !== "system") return { themeColor: ADMIN_THEME_COLOR[theme] };
  return {
    themeColor: [
      {
        media: "(prefers-color-scheme: light)",
        color: ADMIN_THEME_COLOR.light,
      },
      { media: "(prefers-color-scheme: dark)", color: ADMIN_THEME_COLOR.dark },
    ],
  };
}

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await requireAdmin();
  // The sidebar primitive persists its open/collapsed state in this cookie.
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";
  const theme = parseAdminTheme(cookieStore.get(ADMIN_THEME_COOKIE)?.value);

  return (
    <TooltipProvider delayDuration={300}>
      <SidebarProvider
        defaultOpen={defaultOpen}
        data-admin-shell
        data-admin-theme={theme}
        className="text-base"
      >
        <a
          href="#admin-main"
          className="sr-only z-50 rounded-md bg-background px-4 py-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:ring-2 focus:ring-ring"
        >
          {pl.admin.skipToContent}
        </a>
        <AdminSidebar
          user={{ name: session.user.name, email: session.user.email }}
        />
        <SidebarInset id="admin-main" className="min-w-0">
          <AdminHeader theme={theme} />
          <div className="flex-1">{children}</div>
        </SidebarInset>
        <Toaster />
      </SidebarProvider>
    </TooltipProvider>
  );
}
