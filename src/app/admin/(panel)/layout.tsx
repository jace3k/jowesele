import Link from "next/link";
import { pl } from "@/content/pl";
import { requireAdmin } from "@/lib/auth/session";
import { SignOutButton } from "@/components/admin/sign-out-button";

const nav = [
  ["/admin", pl.admin.nav.dashboard],
  ["/admin/zaproszenia", pl.admin.nav.invitations],
  ["/admin/qr", pl.admin.nav.qr],
  ["/admin/eksport", pl.admin.nav.export],
  ["/admin/powiadomienia", pl.admin.nav.notifications],
  ["/admin/wydarzenia", pl.admin.nav.events],
  ["/admin/plan", pl.admin.nav.plan],
  ["/admin/faq", pl.admin.nav.faq],
  ["/admin/noclegi", pl.admin.nav.accommodation],
  ["/admin/aktualnosci", pl.admin.nav.announcements],
  ["/admin/zdjecia", pl.admin.nav.photos],
  ["/admin/ksiega-gosci", pl.admin.nav.guestbook],
  ["/admin/muzyka", pl.admin.nav.music],
  ["/admin/stoly", pl.admin.nav.tables],
  ["/admin/ustawienia", pl.admin.nav.settings],
] as const;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await requireAdmin();
  return (
    <div className="flex min-h-full flex-col md:flex-row">
      <aside className="border-b p-4 md:w-60 md:border-r md:border-b-0">
        <p className="mb-3 font-semibold">{pl.admin.title}</p>
        <nav aria-label="Panel">
          <ul className="flex flex-wrap gap-1 md:flex-col">
            {nav.map(([href, label]) => (
              <li key={href}>
                <Link
                  href={href}
                  className="block rounded-md px-3 py-2 text-sm hover:bg-muted"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-4 text-sm text-muted-foreground">
          {session.user.email} <SignOutButton />
        </div>
      </aside>
      <main className="flex-1">{children}</main>
    </div>
  );
}
