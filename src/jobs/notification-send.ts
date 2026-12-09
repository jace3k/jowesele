import { db } from "@/db";
import { notificationLog } from "@/db/schema";
import {
  loadNotificationContext,
  renderEmail,
  renderSms,
} from "@/lib/notifications/messages";
import { getNotificationService } from "@/lib/notifications/service";
import type { JobPayload } from "./definitions";

/**
 * Sends one notification (runs in the worker):
 *  - logs `skipped` while notifications are switched off in the settings
 *  - loads the guest fresh; email only with email_opt_in and an address, SMS
 *    only with sms_opt_in and a number (consent may have changed since the
 *    job was queued), otherwise logs `skipped`
 *  - an RSVP reminder is skipped once the household has answered
 *  - renders the template (src/emails/*, React Email) or the SMS text
 *  - sends via getNotificationService() and writes notification_log
 *  - throws on provider error so pg-boss retries (each attempt is logged)
 */
export async function sendNotification(
  payload: JobPayload<"notification.send">,
): Promise<void> {
  const { channel, guestId, template } = payload;
  const ctx = await loadNotificationContext(guestId);
  if (!ctx) {
    console.warn(`[notification.send] guest ${guestId} is gone, dropping`);
    return;
  }
  const { guest } = ctx;

  const recipient =
    channel === "email"
      ? guest.emailOptIn
        ? guest.email
        : null
      : guest.smsOptIn
        ? guest.phoneE164
        : null;
  const log = (values: Partial<typeof notificationLog.$inferInsert>) =>
    db.insert(notificationLog).values({
      channel,
      guestId,
      template,
      recipient: recipient ?? "",
      ...values,
    });

  const settings = await db.query.settings.findFirst({
    columns: { notificationsEnabled: true },
  });
  if (!settings?.notificationsEnabled) {
    await log({ status: "skipped", error: "notifications switched off" });
    return;
  }
  if (!recipient) {
    await log({ status: "skipped", error: "no consent or no address" });
    return;
  }
  if (template === "rsvp-reminder" && ctx.invitation.rsvpSubmittedAt) {
    await log({ status: "skipped", error: "already answered" });
    return;
  }

  const service = getNotificationService();
  try {
    const result =
      channel === "email"
        ? await service.sendEmail({
            to: recipient,
            ...(await renderEmail(template, ctx)),
          })
        : await service.sendSms({
            to: recipient,
            text: renderSms(template, ctx),
          });
    await log({
      status: "sent",
      providerMessageId: result.providerMessageId,
      sentAt: new Date(),
    });
  } catch (err) {
    await log({
      status: "failed",
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}
