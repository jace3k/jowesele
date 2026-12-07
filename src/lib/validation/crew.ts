import { z } from "zod";

/** Helper ("Ekipa") form: shared by the client (UX) and the Server Action. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksymalnie ${max} znaków`)
    .transform((v) => (v === "" ? null : v));

export const crewMemberSchema = z.object({
  name: z.string().trim().min(1, "Podaj imię").max(80, "Maksymalnie 80 znaków"),
  role: z
    .string()
    .trim()
    .min(1, "Podaj rolę, np. DJ")
    .max(60, "Maksymalnie 60 znaków"),
  phone: optionalText(30),
  email: z
    .union([z.literal(""), z.email("Nieprawidłowy adres e-mail")])
    .transform((v) => (v === "" ? null : v)),
  adminNote: optionalText(2000),
  showAsContact: z.boolean(),
});

export type CrewMemberInput = z.input<typeof crewMemberSchema>;
export type CrewMemberData = z.output<typeof crewMemberSchema>;
