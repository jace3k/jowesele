import { z } from "zod";
import { fromWarsawLocalInput } from "@/lib/dates";

/**
 * Day planner forms: shared by the client (UX) and re-validated in the Server
 * Actions (authoritative). Messages are Polish: they are shown by the fields.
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

export const scheduleItemSchema = z.object({
  eventId: z.uuid(),
  startsAt: localDateTime,
  title: requiredText(120, "Podaj nazwę punktu"),
  location: optionalText(120),
  description: optionalText(2000),
  privateNote: optionalText(2000),
  visibleToGuests: z.boolean(),
  crewIds: z.array(z.uuid()).max(20),
});

export type ScheduleItemInput = z.input<typeof scheduleItemSchema>;
export type ScheduleItemData = z.output<typeof scheduleItemSchema>;

/** Largest shift in either direction: 12 hours. */
export const MAX_SHIFT_MINUTES = 720;

export const shiftSchema = z.object({
  itemId: z.uuid(),
  minutes: z
    .number()
    .int("Podaj pełne minuty")
    .min(-MAX_SHIFT_MINUTES, `Najwyżej ${MAX_SHIFT_MINUTES} minut`)
    .max(MAX_SHIFT_MINUTES, `Najwyżej ${MAX_SHIFT_MINUTES} minut`)
    .refine((n) => n !== 0, "Podaj liczbę minut różną od zera"),
});
