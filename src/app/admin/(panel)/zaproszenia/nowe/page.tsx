import { AdminPage } from "@/components/admin/admin-page";
import { BackButton } from "@/components/admin/invitations/detail-buttons";
import { emptyGuest } from "@/components/admin/invitations/form-values";
import { InvitationForm } from "@/components/admin/invitations/invitation-form";
import { pl } from "@/content/pl";
import { listEvents, listHotels } from "@/lib/admin/invitations";
import { formatDateTime, warsawIsoDay } from "@/lib/dates";
import { requireAdmin } from "@/lib/auth/session";

const t = pl.admin.invitations;

export const metadata = { title: t.newTitle };

export default async function Page() {
  await requireAdmin();
  const [events, hotels] = await Promise.all([listEvents(), listHotels()]);
  return (
    <AdminPage title={t.newTitle}>
      <InvitationForm
        toolbar={<BackButton />}
        hotels={hotels}
        events={events.map((e) => ({
          id: e.id,
          name: e.name,
          when: formatDateTime(e.startsAt),
          day: warsawIsoDay(e.startsAt),
        }))}
        initial={{
          displayName: "",
          salutation: "",
          maxGuests: "2",
          allowPlusOne: false,
          showDiet: true,
          showAccommodation: true,
          showNotes: true,
          notesAdmin: "",
          // New invitations default to every event; untick e.g. poprawiny.
          eventIds: events.map((e) => e.id),
          accommodationId: "",
          defaultNeedsAccommodation: false,
          defaultAccommodationNights: [],
          guests: [emptyGuest()],
        }}
      />
    </AdminPage>
  );
}
