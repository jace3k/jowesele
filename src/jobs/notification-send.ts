import type { JobPayload } from "./definitions";

/**
 * Sends one notification (runs in the worker):
 *  - loads guest; SMS only when sms_opt_in, email only when email present
 *  - renders template (src/emails/*, React Email) or SMS text
 *  - sends via getNotificationService(), writes notification_log (sent/failed/skipped)
 *  - throws on provider error so pg-boss retries
 */
export async function sendNotification(
  payload: JobPayload<"notification.send">,
): Promise<void> {
  // TODO(notifications): implement as described above.
  console.info(
    `[notification.send] TODO ${payload.channel}/${payload.template} → guest ${payload.guestId}`,
  );
}
