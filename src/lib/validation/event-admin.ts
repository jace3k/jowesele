import { z } from "zod";
import { fromWarsawLocalInput } from "@/lib/dates";

/**
 * Admin event form: shared by the client form (UX) and re-validated in the
 * Server Action (authoritative). Messages are Polish because they are shown
 * next to the fields.
 */
const requiredText = (max: number, empty: string) =>
  z.string().trim().min(1, empty).max(max, `Maksymalnie ${max} znaków`);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksymalnie ${max} znaków`)
    .transform((v) => (v === "" ? null : v));

/** `datetime-local` value in Europe/Warsaw → UTC instant. */
const localDateTime = z.string().transform((v, ctx) => {
  const date = fromWarsawLocalInput(v.trim());
  if (!date) {
    ctx.addIssue({ code: "custom", message: "Podaj datę i godzinę" });
    return z.NEVER;
  }
  return date;
});

const coordinate = (limit: number) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = Number(v.replace(",", "."));
      if (!Number.isFinite(n) || Math.abs(n) > limit) {
        ctx.addIssue({ code: "custom", message: "Nieprawidłowa wartość" });
        return z.NEVER;
      }
      return n;
    });

export const adminEventSchema = z
  .object({
    name: requiredText(120, "Podaj nazwę wydarzenia"),
    startsAt: localDateTime,
    endsAt: z
      .union([z.literal(""), localDateTime])
      .transform((v) => (v === "" ? null : v)),
    venueName: requiredText(160, "Podaj nazwę miejsca"),
    address: requiredText(240, "Podaj adres"),
    mapUrl: z
      .union([
        z.literal(""),
        z.url({
          protocol: /^https?$/,
          message: "Wklej pełny link (https://…)",
        }),
      ])
      .transform((v) => (v === "" ? null : v)),
    lat: coordinate(90),
    lng: coordinate(180),
    /** Markdown */
    description: optionalText(4000),
  })
  .refine((v) => !v.endsAt || v.endsAt > v.startsAt, {
    path: ["endsAt"],
    message: "Koniec musi być po początku",
  })
  .refine((v) => (v.lat === null) === (v.lng === null), {
    path: ["lng"],
    message: "Podaj obie współrzędne albo żadnej",
  });

export type AdminEventInput = z.input<typeof adminEventSchema>;
export type AdminEventData = z.output<typeof adminEventSchema>;

/** Create also says whether every existing invitation gets this event. */
export const createEventSchema = z.object({
  event: adminEventSchema,
  inviteAll: z.boolean(),
});

/** Which invitations are invited to one event (replaces the whole set). */
export const eventInvitationsSchema = z.object({
  invitationIds: z.array(z.uuid()).max(1000),
});
