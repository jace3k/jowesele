import { env } from "@/lib/env";
import { createSmsApiDriver, stripPolishDiacritics } from "@/lib/sms/smsapi";
import { consoleEmailDriver, consoleSmsDriver } from "./drivers/console";
import { createResendDriver } from "./drivers/resend";
import type {
  EmailDriver,
  EmailMessage,
  SendResult,
  SmsDriver,
  SmsMessage,
} from "./types";

/**
 * Single entry point for outgoing email/SMS. Drivers are picked from env
 * (`console` by default). Callers in the web app should NOT call this
 * directly: enqueue a `notification.send` job (src/jobs) so sending is
 * retried and logged in notification_log by the worker.
 */
export class NotificationService {
  constructor(
    private readonly email: EmailDriver,
    private readonly sms: SmsDriver,
    private readonly stripDiacritics: boolean,
  ) {}

  sendEmail(message: EmailMessage): Promise<SendResult> {
    return this.email.send(message);
  }

  sendSms(message: SmsMessage): Promise<SendResult> {
    const text = this.stripDiacritics
      ? stripPolishDiacritics(message.text)
      : message.text;
    return this.sms.send({ ...message, text });
  }
}

/** The SMS text exactly as the service will send it (for previews). */
export function smsTextAsSent(text: string): string {
  return env.SMS_STRIP_DIACRITICS ? stripPolishDiacritics(text) : text;
}

let instance: NotificationService | undefined;

export function getNotificationService(): NotificationService {
  instance ??= new NotificationService(
    env.EMAIL_DRIVER === "resend"
      ? createResendDriver(env.RESEND_API_KEY ?? "", env.EMAIL_FROM)
      : consoleEmailDriver,
    env.SMS_DRIVER === "smsapi"
      ? createSmsApiDriver({
          token: env.SMSAPI_TOKEN ?? "",
          senderName: env.SMS_SENDER_NAME,
          test: env.SMS_TEST_MODE,
        })
      : consoleSmsDriver,
    env.SMS_STRIP_DIACRITICS,
  );
  return instance;
}
