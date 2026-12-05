import {
  Armchair,
  BedDouble,
  Bell,
  BookHeart,
  CalendarHeart,
  CircleHelp,
  FileDown,
  Images,
  LayoutDashboard,
  ListOrdered,
  Mails,
  Megaphone,
  Music,
  QrCode,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { pl } from "@/content/pl";

export type AdminNavItem = { href: string; label: string; icon: LucideIcon };
export type AdminNavGroup = { label: string; items: AdminNavItem[] };

const nav = pl.admin.nav;
const groups = pl.admin.navGroups;

/** Single source of the admin sections: drives the sidebar and the breadcrumb. */
export const adminNav: AdminNavGroup[] = [
  {
    label: groups.overview,
    items: [{ href: "/admin", label: nav.dashboard, icon: LayoutDashboard }],
  },
  {
    label: groups.guests,
    items: [
      { href: "/admin/zaproszenia", label: nav.invitations, icon: Mails },
      { href: "/admin/stoly", label: nav.tables, icon: Armchair },
      { href: "/admin/qr", label: nav.qr, icon: QrCode },
      { href: "/admin/eksport", label: nav.export, icon: FileDown },
    ],
  },
  {
    label: groups.content,
    items: [
      { href: "/admin/wydarzenia", label: nav.events, icon: CalendarHeart },
      { href: "/admin/plan", label: nav.plan, icon: ListOrdered },
      { href: "/admin/noclegi", label: nav.accommodation, icon: BedDouble },
      { href: "/admin/faq", label: nav.faq, icon: CircleHelp },
      { href: "/admin/aktualnosci", label: nav.announcements, icon: Megaphone },
    ],
  },
  {
    label: groups.fromGuests,
    items: [
      { href: "/admin/zdjecia", label: nav.photos, icon: Images },
      { href: "/admin/ksiega-gosci", label: nav.guestbook, icon: BookHeart },
      { href: "/admin/muzyka", label: nav.music, icon: Music },
    ],
  },
  {
    label: groups.system,
    items: [
      { href: "/admin/powiadomienia", label: nav.notifications, icon: Bell },
      { href: "/admin/ustawienia", label: nav.settings, icon: Settings },
    ],
  },
];

export function isActiveHref(pathname: string, href: string) {
  return href === "/admin"
    ? pathname === "/admin"
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function findNavItem(pathname: string) {
  for (const group of adminNav)
    for (const item of group.items)
      if (isActiveHref(pathname, item.href)) return { group, item };
  return null;
}
