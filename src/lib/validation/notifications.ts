import { z } from "zod";

/** Templates the couple can send by hand (the confirmation is automatic). */
export const BROADCAST_TEMPLATES = ["rsvp-reminder", "thank-you"] as const;
/** unanswered = household without an RSVP; attending = guest attends any event. */
export const BROADCAST_AUDIENCES = ["unanswered", "attending", "all"] as const;
export const NOTIFICATION_CHANNELS = ["email", "sms"] as const;
export const LOG_FILTERS = ["all", "sent", "failed", "skipped"] as const;
export type LogFilter = (typeof LOG_FILTERS)[number];

/** Manual send from /admin/powiadomienia; shared by the form and the actions. */
export const broadcastSchema = z
  .object({
    template: z.enum(BROADCAST_TEMPLATES),
    audience: z.enum(BROADCAST_AUDIENCES),
    channels: z
      .array(z.enum(NOTIFICATION_CHANNELS))
      .min(1, "Wybierz co najmniej jeden kanał")
      .transform((c) => [...new Set(c)]),
  })
  .refine(
    (b) => b.template !== "rsvp-reminder" || b.audience === "unanswered",
    {
      path: ["audience"],
      message: "Przypomnienie trafia tylko do zaproszeń bez odpowiedzi",
    },
  );

export type BroadcastInput = z.infer<typeof broadcastSchema>;
