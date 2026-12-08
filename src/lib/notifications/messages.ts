import { eq } from "drizzle-orm";
import { createElement } from "react";
import { render } from "@react-email/render";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { guests } from "@/db/schema";
import RsvpConfirmation from "@/emails/rsvp-confirmation";
import RsvpReminder from "@/emails/rsvp-reminder";
import ThankYou from "@/emails/thank-you";
import type { NotificationTemplate } from "@/jobs/definitions";
import { formatDate, formatIsoDay } from "@/lib/dates";
import { env } from "@/lib/env";

/**
 * Everything a guest notification needs, loaded fresh when the job runs (so a
 * confirmation shows the answer as it stands, not as it was when queued).
 * Shared by the worker only: no `next/*` imports here.
 */
export async function loadNotificationContext(guestId: string) {
  const [guest, settings] = await Promise.all([
    db.query.guests.findFirst({
      where: eq(guests.id, guestId),
      columns: {
        id: true,
        email: true,
        phoneE164: true,
        emailOptIn: true,
        smsOptIn: true,
      },
      with: {
        invitation: {
          columns: {
            token: true,
            displayName: true,
            salutation: true,
            rsvpSubmittedAt: true,
          },
          with: {
            guests: {
              orderBy: (g, { asc }) => [asc(g.sortOrder), asc(g.createdAt)],
              columns: { firstName: true, lastName: true },
              with: { rsvps: { columns: { eventId: true, status: true } } },
            },
            events: {
              with: {
                event: { columns: { id: true, name: true, startsAt: true } },
              },
            },
          },
        },
      },
    }),
    db.query.settings.findFirst({
      columns: { coupleNames: true, weddingDate: true, rsvpDeadline: true },
    }),
  ]);
  if (!guest || !settings) return null;

  const { invitation } = guest;
  const events = invitation.events
    .map((ie) => ie.event)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

  return {
    guest,
    invitation,
    events,
    coupleNames: settings.coupleNames,
    weddingDate: formatIsoDay(settings.weddingDate),
    deadline: settings.rsvpDeadline ? formatDate(settings.rsvpDeadline) : null,
    link: `${env.APP_URL}/g/${invitation.token}`,
  };
}

export type NotificationContext = NonNullable<
  Awaited<ReturnType<typeof loadNotificationContext>>
>;

/** One line per household member, e.g. "Anna: Ślub – będzie, Wesele – nie będzie". */
export function rsvpSummaryLines(ctx: NotificationContext): string[] {
  const t = pl.notifications;
  return ctx.invitation.guests.map((g) => {
    const name = [g.firstName, g.lastName].filter(Boolean).join(" ");
    const statuses = ctx.events.map(
      (e) => g.rsvps.find((r) => r.eventId === e.id)?.status ?? "pending",
    );
    const word = (s: string) =>
      s === "attending"
        ? t.attending
        : s === "declined"
          ? t.declined
          : t.pending;
    // One event, or the same answer everywhere: a single word is enough.
    if (statuses.length > 0 && statuses.every((s) => s === statuses[0])) {
      return t.guestLine(name, word(statuses[0]!));
    }
    return t.guestLine(
      name,
      ctx.events
        .map((e, i) => t.eventAnswer(e.name, word(statuses[i]!)))
        .join(", "),
    );
  });
}

export async function renderEmail(
  template: NotificationTemplate,
  ctx: NotificationContext,
): Promise<{ subject: string; html: string; text: string }> {
  const t = pl.notifications;
  const common = {
    salutation: ctx.invitation.salutation,
    coupleNames: ctx.coupleNames,
    link: ctx.link,
  };
  let subject: string;
  let element;
  switch (template) {
    case "rsvp-confirmation":
      subject = t.confirmation.subject(ctx.coupleNames);
      element = createElement(RsvpConfirmation, {
        ...common,
        summaryLines: rsvpSummaryLines(ctx),
        deadline: ctx.deadline,
      });
      break;
    case "rsvp-reminder":
      subject = t.reminder.subject(ctx.deadline ?? ctx.weddingDate);
      element = createElement(RsvpReminder, {
        ...common,
        weddingDate: ctx.weddingDate,
        deadline: ctx.deadline ?? ctx.weddingDate,
      });
      break;
    case "thank-you":
      subject = t.thankYou.subject(ctx.coupleNames);
      element = createElement(ThankYou, common);
      break;
  }
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  return { subject, html, text };
}

export function renderSms(
  template: NotificationTemplate,
  ctx: NotificationContext,
): string {
  const t = pl.notifications;
  switch (template) {
    case "rsvp-confirmation":
      return t.confirmation.sms(ctx.coupleNames, ctx.link);
    case "rsvp-reminder":
      return t.reminder.sms(
        ctx.coupleNames,
        ctx.deadline ?? ctx.weddingDate,
        ctx.link,
      );
    case "thank-you":
      return t.thankYou.sms(ctx.coupleNames, ctx.link);
  }
}
