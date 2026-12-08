import { z } from "zod";

export const notificationTemplate = z.enum([
  "rsvp-confirmation",
  "rsvp-reminder",
  "thank-you",
]);
export type NotificationTemplate = z.infer<typeof notificationTemplate>;

/** Seconds an RSVP confirmation waits after the first save, so autosaves settle. */
export const RSVP_CONFIRMATION_DELAY_S = 10 * 60;

/**
 * Job names + payload schemas. The single source of truth shared by producers
 * (web app: `enqueue`) and consumers (worker handlers). Payloads are validated
 * on both sides.
 */
export const jobs = {
  "photo.process": {
    schema: z.object({ photoId: z.uuid() }),
    queue: {
      retryLimit: 3,
      retryDelay: 10,
      retryBackoff: true,
      expireInSeconds: 300,
    },
  },
  "notification.send": {
    schema: z.object({
      channel: z.enum(["email", "sms"]),
      guestId: z.uuid(),
      template: notificationTemplate,
      /** Template-specific params. */
      params: z.record(z.string(), z.string()).default({}),
    }),
    queue: {
      retryLimit: 5,
      retryDelay: 30,
      retryBackoff: true,
      expireInSeconds: 120,
    },
  },
  /**
   * Fans an RSVP confirmation out to the household's opted-in guests. Sent
   * delayed and keyed by invitation: the 'short' policy keeps at most one
   * queued job per key, so a burst of autosaves yields one confirmation that
   * shows the answer as it stands when the job runs.
   */
  "rsvp.confirmation": {
    schema: z.object({ invitationId: z.uuid() }),
    queue: {
      policy: "short",
      retryLimit: 3,
      retryDelay: 30,
      retryBackoff: true,
      expireInSeconds: 120,
    },
  },
  /** Daily cron (worker): reminds households that haven't answered yet. */
  "rsvp.reminders": {
    schema: z.object({}),
    queue: {
      policy: "singleton",
      retryLimit: 2,
      retryDelay: 300,
      expireInSeconds: 300,
    },
  },
} as const;

export type JobName = keyof typeof jobs;
export type JobPayload<N extends JobName> = z.infer<(typeof jobs)[N]["schema"]>;
export const jobNames = Object.keys(jobs) as JobName[];
