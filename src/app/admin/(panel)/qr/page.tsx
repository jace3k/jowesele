import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.qr };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.qr}
      todo="Bulk QR ZIP (SVG+PNG per invitation + mapping CSV) via lib/qr.ts; printable PDF later."
    />
  );
}
