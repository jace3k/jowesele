import { and, eq, gte, isNotNull, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { guests, invitations, notificationLog } from "@/db/schema";
import { daysUntil, warsawIsoDay, warsawMidnight } from "@/lib/dates";
import { enqueue } from "./boss";
import type { JobPayload } from "./definitions";

type Channel = "email" | "sms";

/** Channels a guest row has agreed to and can be reached on. */
function channelsOf(g: {
  email: string | null;
  phoneE164: string | null;
  emailOptIn: boolean;
  smsOptIn: boolean;
}): Channel[] {
  const out: Channel[] = [];
  if (g.emailOptIn && g.email) out.push("email");
  if (g.smsOptIn && g.phoneE164) out.push("sms");
  return out;
}

const optedIn = or(
  and(eq(guests.emailOptIn, true), isNotNull(guests.email)),
  and(eq(guests.smsOptIn, true), isNotNull(guests.phoneE164)),
);

/**
 * `rsvp.confirmation`: one `notification.send` per opted-in guest and channel
 * of the household. Each send renders the RSVP as stored at that moment.
 */
export async function fanOutRsvpConfirmation(
  payload: JobPayload<"rsvp.confirmation">,
): Promise<void> {
  const settings = await db.query.settings.findFirst({
    columns: { notificationsEnabled: true },
  });
  if (!settings?.notificationsEnabled) return;

  const rows = await db
    .select({
      id: guests.id,
      email: guests.email,
      phoneE164: guests.phoneE164,
      emailOptIn: guests.emailOptIn,
      smsOptIn: guests.smsOptIn,
    })
    .from(guests)
    .where(and(eq(guests.invitationId, payload.invitationId), optedIn));

  for (const g of rows) {
    for (const channel of channelsOf(g)) {
      await enqueue("notification.send", {
        channel,
        guestId: g.id,
        template: "rsvp-confirmation",
        params: {},
      });
    }
  }
}

/** The ISO day `days` calendar days before `isoDay`. */
function minusDays(isoDay: string, days: number): string {
  const d = new Date(`${isoDay}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

/**
 * `rsvp.reminders` (daily cron): when today is on or after one of the
 * `settings.rsvp_reminder_days` thresholds before the deadline, every
 * opted-in guest of a household without an answer gets one reminder per
 * channel, unless they already got one since the latest threshold passed.
 * That makes a missed cron day, or consent given late, catch up with a
 * single message instead of a burst.
 */
export async function sendRsvpReminders(now: Date = new Date()): Promise<void> {
  const settings = await db.query.settings.findFirst({
    columns: {
      rsvpDeadline: true,
      rsvpReminderDays: true,
      siteReady: true,
      notificationsEnabled: true,
    },
  });
  if (!settings?.notificationsEnabled) return;
  const deadline = settings.rsvpDeadline;
  if (!settings.siteReady || !deadline || deadline <= now) return;
  if (settings.rsvpReminderDays.length === 0) return;

  const deadlineDay = warsawIsoDay(deadline);
  const left = daysUntil(deadlineDay, now);
  const passed = settings.rsvpReminderDays.filter((d) => left <= d);
  if (passed.length === 0) return;
  const since = warsawMidnight(minusDays(deadlineDay, Math.min(...passed)));

  const [targets, recent] = await Promise.all([
    db
      .select({
        id: guests.id,
        email: guests.email,
        phoneE164: guests.phoneE164,
        emailOptIn: guests.emailOptIn,
        smsOptIn: guests.smsOptIn,
      })
      .from(guests)
      .innerJoin(invitations, eq(invitations.id, guests.invitationId))
      .where(and(isNull(invitations.rsvpSubmittedAt), optedIn)),
    db
      .select({
        guestId: notificationLog.guestId,
        channel: notificationLog.channel,
      })
      .from(notificationLog)
      .where(
        and(
          eq(notificationLog.template, "rsvp-reminder"),
          eq(notificationLog.status, "sent"),
          gte(notificationLog.sentAt, since),
        ),
      ),
  ]);
  const done = new Set(recent.map((r) => `${r.guestId}:${r.channel}`));

  let queued = 0;
  for (const g of targets) {
    for (const channel of channelsOf(g)) {
      if (done.has(`${g.id}:${channel}`)) continue;
      await enqueue("notification.send", {
        channel,
        guestId: g.id,
        template: "rsvp-reminder",
        params: {},
      });
      queued++;
    }
  }
  console.info(`[rsvp.reminders] ${left} days left, queued ${queued}`);
}
