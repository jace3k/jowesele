import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { z } from "zod";
import { AdminPage } from "@/components/admin/admin-page";
import { CopyButton } from "@/components/admin/invitations/copy-button";
import {
  DeleteButton,
  RegenerateButton,
} from "@/components/admin/invitations/detail-buttons";
import { QrDownloads } from "@/components/admin/invitations/invitation-dialogs";
import { InvitationPdfButtons } from "@/components/admin/invitations/pdf-menu";
import { qrSrc } from "@/components/admin/invitations/qr-src";
import { InvitationForm } from "@/components/admin/invitations/invitation-form";
import {
  GuestStatusBadge,
  InvitationStatusBadge,
} from "@/components/admin/invitations/status-badge";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";
import {
  getInvitationDetail,
  guestStatus,
  listEvents,
  listHotels,
  type InvitationStatus,
} from "@/lib/admin/invitations";
import { formatDateTime } from "@/lib/dates";
import { env } from "@/lib/env";
import { formatPhone } from "@/lib/phone";

const t = pl.admin.invitations;

export const metadata = { title: t.editTitle };

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border bg-card shadow-xs">
      <h2 className="border-b px-4 py-3 text-sm font-semibold">{title}</h2>
      <div className="grid gap-3 p-4">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

export default async function Page({
  params,
}: PageProps<"/admin/zaproszenia/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [inv, events, hotels] = await Promise.all([
    getInvitationDetail(id),
    listEvents(),
    listHotels(),
  ]);
  if (!inv) notFound();

  const link = `${env.APP_URL}/g/${inv.token}`;
  const eventName = new Map(events.map((e) => [e.id, e.name]));
  const statuses = inv.guests.map((g) => guestStatus(g.rsvps));
  const attending = statuses.filter((s) => s === "attending").length;
  const status: InvitationStatus = inv.rsvpSubmittedAt
    ? attending > 0
      ? "attending"
      : "declined"
    : inv.openCount > 0
      ? "opened"
      : "notOpened";
  const logistics = inv.logistics;

  return (
    <AdminPage
      title={inv.displayName}
      description={<InvitationStatusBadge status={status} />}
      actions={
        <Button asChild variant="ghost" className="h-11 md:h-9">
          <Link href="/admin/zaproszenia">
            <ArrowLeft aria-hidden />
            {t.backToList}
          </Link>
        </Button>
      }
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <InvitationForm
          invitationId={inv.id}
          hotels={hotels}
          events={events.map((e) => ({
            id: e.id,
            name: e.name,
            when: formatDateTime(e.startsAt),
          }))}
          initial={{
            displayName: inv.displayName,
            salutation: inv.salutation,
            maxGuests: String(inv.maxGuests),
            allowPlusOne: inv.allowPlusOne,
            notesAdmin: inv.notesAdmin ?? "",
            eventIds: inv.events.map((e) => e.eventId),
            accommodationId: inv.accommodationId ?? "",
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

        <aside className="flex flex-col gap-4 lg:sticky lg:top-20">
          <Card title={t.side.access}>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">{t.side.code}</p>
              <p className="font-mono text-3xl tracking-[0.3em]">{inv.token}</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element -- auth-gated route, not a static asset */}
            <img
              src={qrSrc(inv.id, inv.token)}
              alt={t.qrAlt(inv.displayName)}
              width={200}
              height={200}
              className="mx-auto aspect-square w-48 rounded-lg border bg-white"
            />
            <QrDownloads id={inv.id} token={inv.token} />
            <InvitationPdfButtons id={inv.id} />
            <p
              className="truncate font-mono text-xs text-muted-foreground"
              title={link}
            >
              {link}
            </p>
            <CopyButton value={link} className="h-11 w-full md:h-9" />
            <RegenerateButton id={inv.id} />
          </Card>

          <Card title={t.side.activity}>
            <dl className="grid gap-2">
              <Row label={t.side.opened}>{inv.openCount}</Row>
              <Row label={t.side.lastOpened}>
                {inv.lastOpenedAt ? formatDateTime(inv.lastOpenedAt) : t.never}
              </Row>
              <Row label={t.side.rsvpAt}>
                {inv.rsvpSubmittedAt
                  ? formatDateTime(inv.rsvpSubmittedAt)
                  : t.side.noRsvp}
              </Row>
            </dl>
          </Card>

          <Card title={t.side.answers}>
            <ul className="grid gap-3">
              {inv.guests.map((g, i) => (
                <li key={g.id} className="grid gap-1 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">
                      {[g.firstName, g.lastName].filter(Boolean).join(" ")}
                    </span>
                    <GuestStatusBadge status={statuses[i] ?? "pending"} />
                  </div>
                  {g.rsvps.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {g.rsvps
                        .map(
                          (r) =>
                            `${eventName.get(r.eventId) ?? "?"}: ${t.guestStatus[r.status]}`,
                        )
                        .join(" · ")}
                    </p>
                  )}
                  {g.preferences &&
                    (g.preferences.diet !== "standard" ||
                      g.preferences.allergies ||
                      g.preferences.needsHighChair) && (
                      <p className="text-xs text-muted-foreground">
                        {[
                          g.preferences.diet !== "standard" &&
                            pl.rsvp.diets[g.preferences.diet],
                          g.preferences.allergies,
                          g.preferences.needsHighChair && pl.rsvp.highChair,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                </li>
              ))}
            </ul>
          </Card>

          {logistics && (
            <Card title={t.side.logistics}>
              <dl className="grid gap-2">
                <Row label={t.side.accommodation}>
                  {logistics.needsAccommodation
                    ? (logistics.accommodationNights ?? t.side.yes)
                    : t.side.no}
                </Row>
                <Row label={t.side.transport}>
                  {logistics.transport
                    ? pl.rsvp.transports[logistics.transport] +
                      (logistics.rideSeatsOffered
                        ? ` (${logistics.rideSeatsOffered})`
                        : "")
                    : "–"}
                </Row>
              </dl>
              {logistics.notes && (
                <p className="rounded-md bg-muted p-2 text-sm whitespace-pre-line">
                  <span className="sr-only">{t.side.notes}: </span>
                  {logistics.notes}
                </p>
              )}
            </Card>
          )}

          <DeleteButton id={inv.id} displayName={inv.displayName} />
        </aside>
      </div>
    </AdminPage>
  );
}
