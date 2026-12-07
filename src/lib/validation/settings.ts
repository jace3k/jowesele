import { z } from "zod";
import { fromWarsawLocalInput } from "@/lib/dates";
import { phoneSchema } from "@/lib/validation/rsvp";

/** Admin settings form: shared by the client form (UX) and the Server Action (authoritative). */
export const MAX_CONTACTS = 4;

const contactSchema = z
  .object({
    name: z.string().trim().max(40, "Maksymalnie 40 znaków"),
    phone: phoneSchema,
  })
  .refine((c) => (c.name === "") === (c.phone === null), {
    path: ["phone"],
    message: "Podaj imię i numer telefonu",
  });

export const settingsSchema = z.object({
  coupleNames: z
    .string()
    .trim()
    .min(1, "Podaj imiona")
    .max(80, "Maksymalnie 80 znaków"),
  weddingDate: z.iso.date("Podaj datę"),
  /** `datetime-local` value in Europe/Warsaw; "" = no deadline. */
  rsvpDeadline: z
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
  photoUploadEnabled: z.boolean(),
  guestbookEnabled: z.boolean(),
  guestbookModeration: z.boolean(),
  guestbookPublic: z.boolean(),
  guestbookTableWriting: z.boolean(),
  galleryPublicToGuests: z.boolean(),
  seatingVisible: z.boolean(),
});

export type SettingsInput = z.input<typeof settingsSchema>;
