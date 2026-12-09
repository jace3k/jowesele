import { z } from "zod";
import { phoneSchema } from "@/lib/validation/rsvp";

/**
 * Admin invitation form: shared by the client form (UX) and re-validated in
 * the Server Action (authoritative). Messages are Polish because they are
 * shown next to the fields.
 */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksymalnie ${max} znaków`)
    .transform((v) => (v === "" ? null : v));

export const adminGuestSchema = z
  .object({
    /** Existing guest id; absent for a guest added in this form. */
    id: z.uuid().optional(),
    firstName: z
      .string()
      .trim()
      .min(1, "Podaj imię")
      .max(80, "Maksymalnie 80 znaków"),
    lastName: z.string().trim().max(80, "Maksymalnie 80 znaków"),
    isChild: z.boolean(),
    childAge: z
      .union([z.literal(""), z.coerce.number().int().min(0).max(17)])
      .transform((v) => (v === "" ? null : v))
      .nullable(),
    email: z
      .union([
        z.literal(""),
        z.email({ message: "Nieprawidłowy adres e-mail" }),
      ])
      .transform((v) => (v === "" ? null : v.toLowerCase())),
    phone: phoneSchema,
  })
  .transform((g) => ({ ...g, childAge: g.isChild ? g.childAge : null }));

export const adminInvitationSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, "Podaj nazwę zaproszenia")
      .max(120, "Maksymalnie 120 znaków"),
    salutation: z
      .string()
      .trim()
      .min(1, "Podaj powitanie")
      .max(160, "Maksymalnie 160 znaków"),
    maxGuests: z.coerce
      .number()
      .int("Podaj liczbę całkowitą")
      .min(1, "Co najmniej 1")
      .max(20, "Maksymalnie 20"),
    allowPlusOne: z.boolean(),
    showDiet: z.boolean(),
    showAccommodation: z.boolean(),
    showNotes: z.boolean(),
    notesAdmin: optionalText(2000),
    /** Admin-only group; "" or null = ungrouped. */
    groupId: z
      .union([z.uuid(), z.literal(""), z.null()])
      .transform((v) => v || null),
    eventIds: z.array(z.uuid()).max(20),
    /** Hotel shown on the invitation; "" or null = none. */
    accommodationId: z
      .union([z.uuid(), z.literal(""), z.null()])
      .transform((v) => v || null),
    /** Preset hotel answer the guests see until they save their own. */
    defaultNeedsAccommodation: z.boolean(),
    /** Preset nights (YYYY-MM-DD, the evening each starts). */
    defaultAccommodationNights: z
      .array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
      .max(31),
    guests: z
      .array(adminGuestSchema)
      .min(1, "Dodaj co najmniej jednego gościa")
      .max(20),
  })
  .refine((v) => v.guests.length <= v.maxGuests, {
    path: ["maxGuests"],
    message: "Limit jest mniejszy niż liczba gości na liście",
  });

export type AdminInvitationInput = z.input<typeof adminInvitationSchema>;
export type AdminInvitationData = z.output<typeof adminInvitationSchema>;

/** First error message per field path ("guests.0.firstName" → message). */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    out[key] ??= issue.message;
  }
  return out;
}
