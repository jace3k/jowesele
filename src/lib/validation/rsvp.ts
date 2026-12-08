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

export const guestRsvpSchema = z.object({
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
});

/** One guest's contact details and notification consent (guest page). */
export const guestContactSchema = z
  .object({
    guestId: z.uuid(),
    email: z
      .union([
        z.literal(""),
        z.email({ message: "Nieprawidłowy adres e-mail" }).max(254),
      ])
      .transform((v) => (v === "" ? null : v.toLowerCase())),
    phone: phoneSchema,
    emailOptIn: z.boolean(),
    smsOptIn: z.boolean(),
  })
  .refine((g) => !g.emailOptIn || !!g.email, {
    path: ["email"],
    message: "Podaj adres e-mail, aby otrzymywać e-maile",
  })
  .refine((g) => !g.smsOptIn || !!g.phone, {
    path: ["phone"],
    message: "Podaj numer telefonu, aby otrzymywać SMS-y",
  });

export const contactsSubmissionSchema = z.object({
  guests: z.array(guestContactSchema).min(1).max(20),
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
