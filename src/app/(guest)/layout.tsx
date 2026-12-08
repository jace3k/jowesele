import Link from "next/link";
import { ComingSoon } from "@/components/guest/coming-soon";
import { MAIN_ID, SiteMenu } from "@/components/guest/site-menu";
import { InstallHint } from "@/components/install-hint";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { getAdminSession } from "@/lib/auth/session";
import { visibleGuestLinks } from "@/lib/guest-nav";

export default async function GuestLayout({ children }: LayoutProps<"/">) {
  const row = await db.query.settings.findFirst({
    columns: { coupleNames: true, siteReady: true },
  });
  const ready = row?.siteReady ?? false;
  // Only an admin session bypasses the gate; guest cookies never do.
  const isAdmin = ready ? false : (await getAdminSession()) !== null;

  if (!ready && !isAdmin) {
    return (
      <ComingSoon coupleNames={row?.coupleNames ?? pl.home.coupleFallback} />
    );
  }

  const links = await visibleGuestLinks();

  return (
    <>
      <ServiceWorkerRegister />
      {isAdmin && (
        <div
          role="status"
          className="relative z-50 flex flex-wrap items-center justify-center gap-x-3 bg-amber-100 px-4 py-2 text-center text-sm text-amber-950"
        >
          {pl.comingSoon.adminNotice}
          <Link
            href="/admin/ustawienia"
            className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
          >
            {pl.comingSoon.adminLink}
          </Link>
        </div>
      )}
      {links.length > 0 && <SiteMenu visible={links} />}
      <main id={MAIN_ID} className="flex-1">
        {children}
      </main>
      <InstallHint />
    </>
  );
}
