import { count } from "drizzle-orm";
import { AdminPage } from "@/components/admin/admin-page";
import { BackToEventsButton } from "@/components/admin/events/event-buttons";
import { EventForm } from "@/components/admin/events/event-form";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { invitations } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";

const t = pl.admin.events;

export const metadata = { title: t.newTitle };

export default async function Page() {
  await requireAdmin();
  const [[row], s] = await Promise.all([
    db.select({ n: count() }).from(invitations),
    db.query.settings.findFirst({ columns: { weddingDate: true } }),
  ]);
  // Prefill the wedding day, so only the hour needs changing.
  const day = s?.weddingDate;
  return (
    <AdminPage title={t.newTitle}>
      <EventForm
        toolbar={<BackToEventsButton />}
        invitationCount={row?.n ?? 0}
        initial={{
          name: "",
          startsAt: day ? `${day}T15:00` : "",
          endsAt: "",
          venueName: "",
          address: "",
          mapUrl: "",
          lat: "",
          lng: "",
          description: "",
        }}
      />
    </AdminPage>
  );
}
