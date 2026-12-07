import { z } from "zod";

/**
 * Accommodation ("Noclegi") forms: shared by the client (UX) and re-validated
 * in the Server Actions (authoritative). Messages are Polish: they are shown
 * by the fields. Number fields arrive as strings straight from the inputs.
 */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksymalnie ${max} znaków`)
    .transform((v) => (v === "" ? null : v));

const optionalNumber = (opts: {
  min: number;
  max: number;
  int: boolean;
  message: string;
}) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = Number(v.replace(",", "."));
      if (
        !Number.isFinite(n) ||
        n < opts.min ||
        n > opts.max ||
        (opts.int && !Number.isInteger(n))
      ) {
        ctx.addIssue({ code: "custom", message: opts.message });
        return z.NEVER;
      }
      return n;
    });

export const accommodationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Podaj nazwę")
    .max(120, "Maksymalnie 120 znaków"),
  address: optionalText(200),
  distanceKm: optionalNumber({
    min: 0,
    max: 1000,
    int: false,
    message: "Podaj odległość w km, np. 2,5",
  }),
  url: z
    .string()
    .trim()
    .max(500, "Maksymalnie 500 znaków")
    .refine(
      (v) => v === "" || /^https?:\/\/\S+$/i.test(v),
      "Adres strony musi zaczynać się od https://",
    )
    .transform((v) => (v === "" ? null : v)),
  phone: optionalText(30),
  discountCode: optionalText(60),
  notes: optionalText(2000),
  capacity: optionalNumber({
    min: 1,
    max: 999,
    int: true,
    message: "Podaj liczbę miejsc (1–999)",
  }),
});

export type AccommodationInput = z.input<typeof accommodationSchema>;
export type AccommodationData = z.output<typeof accommodationSchema>;

export const moveAccommodationSchema = z.object({
  id: z.uuid(),
  direction: z.enum(["up", "down"]),
});

export const assignAccommodationSchema = z.object({
  invitationId: z.uuid(),
  /** Null removes the assignment. */
  accommodationId: z.uuid().nullable(),
});
