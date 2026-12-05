import { z } from "zod";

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
      template: z.enum([
        "rsvp-confirmation",
        "rsvp-reminder",
        "announcement",
        "thank-you",
      ]),
      /** Template-specific params (e.g. announcementId). */
      params: z.record(z.string(), z.string()).default({}),
    }),
    queue: {
      retryLimit: 5,
      retryDelay: 30,
      retryBackoff: true,
      expireInSeconds: 120,
    },
  },
} as const;

export type JobName = keyof typeof jobs;
export type JobPayload<N extends JobName> = z.infer<(typeof jobs)[N]["schema"]>;
export const jobNames = Object.keys(jobs) as JobName[];
