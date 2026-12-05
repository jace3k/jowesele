import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { AdminPage } from "@/components/admin/admin-page";
import { emptyGuest } from "@/components/admin/invitations/form-values";
import { InvitationForm } from "@/components/admin/invitations/invitation-form";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";
import { listEvents } from "@/lib/admin/invitations";
import { formatDateTime } from "@/lib/dates";

const t = pl.admin.invitations;

export const metadata = { title: t.newTitle };

export default async function Page() {
  const events = await listEvents();
  return (
    <AdminPage
      title={t.newTitle}
      actions={
        <Button asChild variant="ghost" className="h-11 md:h-9">
          <Link href="/admin/zaproszenia">
            <ArrowLeft aria-hidden />
            {t.backToList}
          </Link>
        </Button>
      }
    >
      <InvitationForm
        events={events.map((e) => ({
          id: e.id,
          name: e.name,
          when: formatDateTime(e.startsAt),
        }))}
        initial={{
          displayName: "",
          salutation: "",
          maxGuests: "2",
          allowPlusOne: false,
          notesAdmin: "",
          // New invitations default to every event; untick e.g. poprawiny.
          eventIds: events.map((e) => e.id),
          guests: [emptyGuest()],
        }}
      />
    </AdminPage>
  );
}
