import { z } from "zod";
import { normalizePhone } from "@/lib/phone";

/**
 * Shared RSVP schema: used by the client form (UX) and re-validated in the
 * Server Action (authoritative). Ownership checks (guest belongs to the
 * session's invitation, event is in invitation_events) happen server-side.
 */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();

const dietSchema = z
  .enum(["standard", "vegetarian", "vegan", "gluten_free", "other"])
  .default("standard");

export const phoneSchema = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    const e164 = normalizePhone(v);
    if (!e164) {
      ctx.addIssue({ code: "custom", message: "Nieprawidłowy numer telefonu" });
      return z.NEVER;
    }
    return e164;
  });

export const guestRsvpSchema = z
  .object({
    guestId: z.uuid(),
    events: z.array(
      z.object({
        eventId: z.uuid(),
        status: z.enum(["attending", "declined"]),
      }),
    ),
    diet: dietSchema,
    allergies: optionalText(500),
    needsHighChair: z.boolean().default(false),
    email: z
      .union([
        z.literal(""),
        z.email({ message: "Nieprawidłowy adres e-mail" }),
      ])
      .transform((v) => (v === "" ? null : v.toLowerCase()))
      .optional(),
    phone: phoneSchema.optional(),
    emailOptIn: z.boolean().default(false),
    smsOptIn: z.boolean().default(false),
  })
  .refine((g) => !g.smsOptIn || !!g.phone, {
    path: ["phone"],
    message: "Podaj numer telefonu, aby otrzymywać SMS-y",
  });

/** The companion a guest may bring (invitation.allow_plus_one). */
export const plusOneSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().max(80).default(""),
  diet: dietSchema,
  /** The companion's own answer per event; omitted = same as the guests. */
  events: z
    .array(
      z.object({
        eventId: z.uuid(),
        status: z.enum(["attending", "declined"]),
      }),
    )
    .optional(),
});

export const rsvpSubmissionSchema = z.object({
  guests: z.array(guestRsvpSchema).min(1).max(20),
  plusOne: plusOneSchema.nullable().optional(),
  logistics: z.object({
    needsAccommodation: z.boolean().default(false),
    accommodationNights: optionalText(200),
    transport: z
      .enum(["own", "bus", "need_ride", "offer_ride"])
      .nullable()
      .optional(),
    rideSeatsOffered: z.number().int().min(1).max(8).nullable().optional(),
    notes: optionalText(1000),
  }),
});

export type RsvpSubmission = z.infer<typeof rsvpSubmissionSchema>;
