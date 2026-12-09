import { z } from "zod";
import { fromWarsawLocalInput } from "@/lib/dates";
import { phoneSchema } from "@/lib/validation/rsvp";

/** Admin settings form: shared by the client form (UX) and the Server Action (authoritative). */
export const MAX_CONTACTS = 4;

const REMINDER_DAYS_MESSAGE =
  "Podaj liczby dni od 1 do 60, oddzielone przecinkami";

const contactSchema = z
  .object({
    name: z.string().trim().max(40, "Maksymalnie 40 znaków"),
    phone: phoneSchema,
  })
  .refine((c) => (c.name === "") === (c.phone === null), {
    path: ["phone"],
    message: "Podaj imię i numer telefonu",
  });

/** `datetime-local` value in Europe/Warsaw; "" = none. */
const localDateTime = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    const d = fromWarsawLocalInput(v);
    if (!d) {
      ctx.addIssue({ code: "custom", message: "Nieprawidłowa data" });
      return z.NEVER;
    }
    return d;
  });

export const settingsSchema = z.object({
  coupleNames: z
    .string()
    .trim()
    .min(1, "Podaj imiona")
    .max(80, "Maksymalnie 80 znaków"),
  weddingDate: z.iso.date("Podaj datę"),
  /** `datetime-local` value in Europe/Warsaw; "" = no deadline. */
  rsvpDeadline: localDateTime,
  /** Text input, e.g. "7, 2": days before the deadline; "" = no reminders. */
  rsvpReminderDays: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const parts = v.split(/[\s,;]+/).filter(Boolean);
      const days = parts.map(Number);
      if (
        parts.length > 5 ||
        days.some((d) => !Number.isInteger(d) || d < 1 || d > 60)
      ) {
        ctx.addIssue({ code: "custom", message: REMINDER_DAYS_MESSAGE });
        return z.NEVER;
      }
      return [...new Set(days)].sort((a, b) => b - a);
    }),
  contacts: z
    .array(contactSchema)
    .max(MAX_CONTACTS)
    .transform((rows) =>
      rows
        .filter((c) => c.phone !== null)
        .map((c) => ({ name: c.name, phone: c.phone! })),
    ),
  siteReady: z.boolean(),
  notificationsEnabled: z.boolean(),
  photoUploadEnabled: z.boolean(),
  guestbookEnabled: z.boolean(),
  guestbookModeration: z.boolean(),
  guestbookPublic: z.boolean(),
  guestbookTableWriting: z.boolean(),
  galleryPublicToGuests: z.boolean(),
  seatingVisible: z.boolean(),
  musicEnabled: z.boolean(),
  musicModeration: z.boolean(),
  musicPublic: z.boolean(),
  /** Text input value; a whole number of requests per household. */
  musicRequestLimit: z
    .string()
    .trim()
    .regex(/^\d{1,2}$/, "Podaj liczbę od 1 do 50")
    .transform(Number)
    .refine((n) => n >= 1 && n <= 50, "Podaj liczbę od 1 do 50"),
  musicRequestDeadline: localDateTime,
});

export type SettingsInput = z.input<typeof settingsSchema>;
