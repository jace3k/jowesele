import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminPage } from "@/components/admin/admin-page";
import {
  BackButton,
  DeleteInvitationButton,
  InvitationAccessActions,
  ResetInvitationButton,
} from "@/components/admin/invitations/detail-buttons";
import { InvitationAnswers } from "@/components/admin/invitations/invitation-answers";
import { InvitationForm } from "@/components/admin/invitations/invitation-form";
import {
  InvitationTabs,
  type InvitationTab,
} from "@/components/admin/invitations/invitation-tabs";
import { qrSrc } from "@/components/admin/invitations/qr-src";
import { InvitationStatusBadge } from "@/components/admin/invitations/status-badge";
import { pl } from "@/content/pl";
import {
  getInvitationDetail,
  guestStatus,
  listEvents,
  listGroups,
  listHotels,
  type InvitationStatus,
} from "@/lib/admin/invitations";
import { parseNights } from "@/lib/accommodation-nights";
import { formatDateTime, warsawIsoDay } from "@/lib/dates";
import { env } from "@/lib/env";
import { formatPhone } from "@/lib/phone";
import { requireAdmin } from "@/lib/auth/session";

const t = pl.admin.invitations;

export const metadata = { title: t.editTitle };

export default async function Page({
  params,
  searchParams,
}: PageProps<"/admin/zaproszenia/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [inv, events, hotels, groups, sp] = await Promise.all([
    getInvitationDetail(id),
    listEvents(),
    listHotels(),
    listGroups(),
    searchParams,
  ]);
  if (!inv) notFound();

  const initialTab: InvitationTab =
    sp.tab === "odpowiedzi" ? "odpowiedzi" : "zaproszenie";
  const link = `${env.APP_URL}/g/${inv.token}`;
  const attending = inv.guests.filter(
    (g) => guestStatus(g.rsvps) === "attending",
  ).length;
  const status: InvitationStatus = inv.rsvpSubmittedAt
    ? attending > 0
      ? "attending"
      : "declined"
    : inv.openCount > 0
      ? "opened"
      : "notOpened";

  // Anything the guests left behind that a reset would clear.
  const resettable =
    inv.openCount > 0 ||
    inv.rsvpSubmittedAt !== null ||
    inv.logistics != null ||
    inv.guests.some((g) => g.isPlusOne || g.rsvps.length > 0 || g.preferences);

  const access = (
    <section className="rounded-xl border bg-card shadow-xs">
      <header className="border-b px-4 py-3 md:px-5">
        <h2 className="text-base font-semibold">{t.access.title}</h2>
        <p className="text-sm text-muted-foreground">{t.access.hint}</p>
      </header>
      <div className="flex flex-col gap-5 p-4 sm:flex-row sm:items-center md:p-5">
        {/* eslint-disable-next-line @next/next/no-img-element -- auth-gated route, not a static asset */}
        <img
          src={qrSrc(inv.id, inv.token)}
          alt={t.qrAlt(inv.displayName)}
          width={160}
          height={160}
          className="aspect-square w-40 shrink-0 self-center rounded-lg border bg-white sm:self-auto"
        />
        <div className="grid min-w-0 flex-1 gap-4">
          <dl className="grid gap-4 md:grid-cols-[auto_minmax(0,1fr)] md:gap-8">
            <div className="grid gap-1">
              <dt className="text-xs text-muted-foreground">{t.access.code}</dt>
              <dd className="font-mono text-2xl tracking-[0.25em]">
                {inv.token}
              </dd>
            </div>
            <div className="grid min-w-0 gap-1">
              <dt className="text-xs text-muted-foreground">{t.access.link}</dt>
              <dd
                className="truncate font-mono text-sm text-muted-foreground md:pt-2"
                title={link}
              >
                {link}
              </dd>
            </div>
          </dl>
          <InvitationAccessActions id={inv.id} token={inv.token} link={link} />
        </div>
      </div>
    </section>
  );

  return (
    <AdminPage
      title={inv.displayName}
      description={<InvitationStatusBadge status={status} />}
      back={<BackButton />}
    >
      <InvitationTabs
        initialTab={initialTab}
        answersBadge={
          inv.rsvpSubmittedAt
            ? t.attendingOf(attending, inv.guests.length)
            : undefined
        }
        settings={
          <div className="flex flex-col gap-6">
            <InvitationForm
              // A companion added or removed on the answers tab: start from
              // the new guest list, or autosave would undo it.
              key={inv.guests.find((g) => g.isPlusOne)?.id ?? "none"}
              invitationId={inv.id}
              answered={inv.logistics !== null && inv.logistics !== undefined}
              hotels={hotels}
              groups={groups}
              toolbar={
                <DeleteInvitationButton
                  id={inv.id}
                  displayName={inv.displayName}
                />
              }
              events={events.map((e) => ({
                id: e.id,
                name: e.name,
                when: formatDateTime(e.startsAt),
                day: warsawIsoDay(e.startsAt),
              }))}
              initial={{
                displayName: inv.displayName,
                salutation: inv.salutation,
                maxGuests: String(inv.maxGuests),
                allowPlusOne: inv.allowPlusOne,
                showDiet: inv.showDiet,
                showAccommodation: inv.showAccommodation,
                showNotes: inv.showNotes,
                notesAdmin: inv.notesAdmin ?? "",
                groupId: inv.groupId ?? "",
                eventIds: inv.events.map((e) => e.eventId),
                accommodationId: inv.accommodationId ?? "",
                defaultNeedsAccommodation: inv.defaultNeedsAccommodation,
                defaultAccommodationNights: parseNights(
                  inv.defaultAccommodationNights,
                ),
                guests: inv.guests.map((g) => ({
                  id: g.id,
                  firstName: g.firstName,
                  lastName: g.lastName,
                  isChild: g.isChild,
                  childAge: g.childAge === null ? "" : String(g.childAge),
                  email: g.email ?? "",
                  phone: g.phoneE164 ? formatPhone(g.phoneE164) : "",
                  isPlusOne: g.isPlusOne,
                  emailOptIn: g.emailOptIn,
                  smsOptIn: g.smsOptIn,
                })),
              }}
            />
            {access}
          </div>
        }
        answers={
          <div className="flex flex-col gap-6">
            <InvitationAnswers inv={inv} events={events} />
            {resettable && (
              <section className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between md:p-5">
                <div className="grid gap-0.5">
                  <h2 className="text-base font-semibold">{t.reset}</h2>
                  <p className="max-w-prose text-sm text-muted-foreground">
                    {t.resetHint}
                  </p>
                </div>
                <ResetInvitationButton
                  id={inv.id}
                  displayName={inv.displayName}
                />
              </section>
            )}
          </div>
        }
      />
    </AdminPage>
  );
}
