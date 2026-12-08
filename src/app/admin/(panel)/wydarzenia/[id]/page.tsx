import { Mails } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminPage } from "@/components/admin/admin-page";
import { adminButton } from "@/components/admin/controls";
import {
  BackToEventsButton,
  DeleteEventButton,
} from "@/components/admin/events/event-buttons";
import { EventForm } from "@/components/admin/events/event-form";
import { EventInvitations } from "@/components/admin/events/event-invitations";
import { EventTabs, type EventTab } from "@/components/admin/events/event-tabs";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";
import { eventWhen, getEventDetail } from "@/lib/admin/events";
import { toWarsawLocalInput } from "@/lib/dates";
import { requireAdmin } from "@/lib/auth/session";

const t = pl.admin.events;

export const metadata = { title: t.editTitle };

function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: number;
  hint?: string;
  tone?: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-card p-4 shadow-xs">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={`font-display text-3xl font-semibold tabular-nums ${tone ?? ""}`}
      >
        {value}
      </p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default async function Page({
  params,
  searchParams,
}: PageProps<"/admin/wydarzenia/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [detail, sp] = await Promise.all([getEventDetail(id), searchParams]);
  if (!detail) notFound();
  const { event, invitations, totals } = detail;

  const initialTab: EventTab = sp.tab === "goscie" ? "goscie" : "wydarzenie";
  const when = eventWhen(event.startsAt, event.endsAt);

  return (
    <AdminPage
      title={event.name}
      description={`${when.day} · ${when.time} · ${event.venueName}`}
      back={<BackToEventsButton />}
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label={t.stats.invited}
          value={totals.guests}
          hint={t.stats.invitedHint(totals.invitations, totals.children)}
        />
        <Stat
          label={t.stats.attending}
          value={totals.attending}
          tone="text-success"
          hint={t.stats.attendingHint(totals.attendingChildren) || undefined}
        />
        <Stat
          label={t.stats.declined}
          value={totals.declined}
          tone="text-destructive"
        />
        <Stat label={t.stats.pending} value={totals.pending} />
      </div>

      <EventTabs
        initialTab={initialTab}
        guestsBadge={t.guestsInvited(totals.guests)}
        details={
          <EventForm
            eventId={event.id}
            toolbar={
              <>
                <Button asChild variant="outline" className={adminButton}>
                  <Link href={`/admin/zaproszenia?event=${event.id}`}>
                    <Mails aria-hidden />
                    {t.showInvitations}
                  </Link>
                </Button>
                <DeleteEventButton
                  id={event.id}
                  name={event.name}
                  invitations={totals.invitations}
                  answers={totals.attending + totals.declined}
                />
              </>
            }
            initial={{
              name: event.name,
              startsAt: toWarsawLocalInput(event.startsAt),
              endsAt: event.endsAt ? toWarsawLocalInput(event.endsAt) : "",
              venueName: event.venueName,
              address: event.address,
              mapUrl: event.mapUrl ?? "",
              lat: event.lat === null ? "" : String(event.lat),
              lng: event.lng === null ? "" : String(event.lng),
              description: event.description ?? "",
            }}
          />
        }
        guests={
          <EventInvitations eventId={event.id} invitations={invitations} />
        }
      />
    </AdminPage>
  );
}
