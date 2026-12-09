import { z } from "zod";

/** Accent colours an invitation group can have (mirrors the `group_color` enum). */
export const groupColors = [
  "sage",
  "teal",
  "sky",
  "indigo",
  "plum",
  "rose",
  "amber",
  "slate",
] as const;
export type GroupColor = (typeof groupColors)[number];

/** List filter value (`?group=none`) for invitations without a group. */
export const NO_GROUP = "none";

/** Create / edit an invitation group (client form for UX, re-checked on the server). */
export const invitationGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Podaj nazwę grupy")
    .max(60, "Maksymalnie 60 znaków"),
  color: z.enum(groupColors),
});

export type InvitationGroupInput = z.input<typeof invitationGroupSchema>;
