import { requireAdmin } from "@/lib/auth/session";

/**
 * Admin-only pages without the panel shell: printouts and full-screen views
 * (guestbook keepsake, live wall). They use the guest "Dworek" look because
 * guests see them (on paper or on the venue screen).
 */
export default async function BareAdminLayout({
  children,
}: LayoutProps<"/admin">) {
  await requireAdmin();
  return children;
}
