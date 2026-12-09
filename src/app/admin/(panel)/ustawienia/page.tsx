import { AdminPage } from "@/components/admin/admin-page";
import {
  SettingsForm,
  TableQrSection,
} from "@/components/admin/settings/settings-form";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { toWarsawLocalInput } from "@/lib/dates";
import { formatPhone } from "@/lib/phone";
import { requireAdmin } from "@/lib/auth/session";

export const metadata = { title: pl.admin.nav.settings };

export default async function Page() {
  await requireAdmin();
  const s = await db.query.settings.findFirst();
  if (!s)
    throw new Error(
      "Settings row missing: run the migrate service (docker compose run --rm migrate, or pnpm db:migrate)",
    );

  return (
    <AdminPage
      title={pl.admin.nav.settings}
      description={pl.admin.settings.description}
    >
      <div className="grid max-w-3xl gap-6">
        <SettingsForm
          initial={{
            coupleNames: s.coupleNames,
            weddingDate: s.weddingDate,
            rsvpDeadline: s.rsvpDeadline
              ? toWarsawLocalInput(s.rsvpDeadline)
              : "",
            rsvpReminderDays: s.rsvpReminderDays.join(", "),
            contacts: s.contactPhones.map((c) => ({
              name: c.name,
              phone: formatPhone(c.phone),
            })),
            siteReady: s.siteReady,
            notificationsEnabled: s.notificationsEnabled,
            photoUploadEnabled: s.photoUploadEnabled,
            guestbookEnabled: s.guestbookEnabled,
            guestbookModeration: s.guestbookModeration,
            guestbookPublic: s.guestbookPublic,
            guestbookTableWriting: s.guestbookTableWriting,
            galleryPublicToGuests: s.galleryPublicToGuests,
            seatingVisible: s.seatingVisible,
            musicEnabled: s.musicEnabled,
            musicModeration: s.musicModeration,
            musicPublic: s.musicPublic,
            musicRequestLimit: String(s.musicRequestLimit),
            musicRequestDeadline: s.musicRequestDeadline
              ? toWarsawLocalInput(s.musicRequestDeadline)
              : "",
          }}
        />
        <TableQrSection />
      </div>
    </AdminPage>
  );
}
