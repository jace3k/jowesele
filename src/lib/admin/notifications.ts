import "server-only";
import {
  and,
  count,
  desc,
  eq,
  exists,
  isNotNull,
  isNull,
  or,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import {
  guests,
  invitations,
  notificationLog,
  rsvpResponses,
} from "@/db/schema";
import type { BroadcastInput, LogFilter } from "@/lib/validation/notifications";

type Channel = "email" | "sms";

const emailReachable = and(
  eq(guests.emailOptIn, true),
  isNotNull(guests.email),
);
const smsReachable = and(
  eq(guests.smsOptIn, true),
  isNotNull(guests.phoneE164),
);

/**
 * Who a broadcast reaches: one entry per opted-in guest and chosen channel.
 * Consent is checked again by the worker at send time.
 */
export async function findBroadcastTargets(input: BroadcastInput) {
  const audience =
    input.audience === "unanswered"
      ? isNull(invitations.rsvpSubmittedAt)
      : input.audience === "attending"
        ? exists(
            db
              .select({ one: sql`1` })
              .from(rsvpResponses)
              .where(
                and(
                  eq(rsvpResponses.guestId, guests.id),
                  eq(rsvpResponses.status, "attending"),
                ),
              ),
          )
        : undefined;

  const rows = await db
    .select({
      guestId: guests.id,
      invitationId: guests.invitationId,
      email: sql<boolean>`coalesce(${emailReachable}, false)`,
      sms: sql<boolean>`coalesce(${smsReachable}, false)`,
    })
    .from(guests)
    .innerJoin(invitations, eq(invitations.id, guests.invitationId))
    .where(and(audience, or(emailReachable, smsReachable)))
    .orderBy(invitations.displayName, guests.sortOrder);

  const targets: { guestId: string; channel: Channel }[] = [];
  const households = new Set<string>();
  for (const r of rows) {
    for (const channel of input.channels) {
      if (!r[channel]) continue;
      targets.push({ guestId: r.guestId, channel });
      households.add(r.invitationId);
    }
  }
  return {
    targets,
    counts: {
      email: targets.filter((t) => t.channel === "email").length,
      sms: targets.filter((t) => t.channel === "sms").length,
      households: households.size,
    },
  };
}

/** Headline figures for the page. */
export async function getNotificationStats() {
  const [[consent], [unanswered], log] = await Promise.all([
    db
      .select({
        email: count(sql`case when ${emailReachable} then 1 end`),
        sms: count(sql`case when ${smsReachable} then 1 end`),
      })
      .from(guests),
    db
      .select({
        total: count(sql`distinct ${invitations.id}`),
        reachable: count(
          sql`distinct case when ${or(emailReachable, smsReachable)} then ${invitations.id} end`,
        ),
      })
      .from(invitations)
      .leftJoin(guests, eq(guests.invitationId, invitations.id))
      .where(isNull(invitations.rsvpSubmittedAt)),
    db
      .select({ status: notificationLog.status, n: count() })
      .from(notificationLog)
      .groupBy(notificationLog.status),
  ]);
  const byStatus = Object.fromEntries(log.map((r) => [r.status, r.n]));
  return {
    emailConsent: consent?.email ?? 0,
    smsConsent: consent?.sms ?? 0,
    unanswered: unanswered?.total ?? 0,
    unansweredReachable: unanswered?.reachable ?? 0,
    sent: byStatus.sent ?? 0,
    failed: byStatus.failed ?? 0,
  };
}

export const LOG_PAGE_SIZE = 50;

/** The newest notification_log rows, with the guest's name when still known. */
export async function listNotificationLog(filter: LogFilter, page: number) {
  const where =
    filter === "all" ? undefined : eq(notificationLog.status, filter);
  const [rows, [total]] = await Promise.all([
    db
      .select({
        id: notificationLog.id,
        channel: notificationLog.channel,
        template: notificationLog.template,
        status: notificationLog.status,
        recipient: notificationLog.recipient,
        error: notificationLog.error,
        createdAt: notificationLog.createdAt,
        firstName: guests.firstName,
        lastName: guests.lastName,
        invitationId: guests.invitationId,
      })
      .from(notificationLog)
      .leftJoin(guests, eq(guests.id, notificationLog.guestId))
      .where(where)
      .orderBy(desc(notificationLog.createdAt))
      .limit(LOG_PAGE_SIZE)
      .offset((page - 1) * LOG_PAGE_SIZE),
    db.select({ n: count() }).from(notificationLog).where(where),
  ]);
  return {
    rows: rows.map((r) => ({
      ...r,
      guestName: r.firstName
        ? [r.firstName, r.lastName].filter(Boolean).join(" ")
        : null,
    })),
    pages: Math.max(1, Math.ceil((total?.n ?? 0) / LOG_PAGE_SIZE)),
  };
}

export type NotificationLogRow = Awaited<
  ReturnType<typeof listNotificationLog>
>["rows"][number];
