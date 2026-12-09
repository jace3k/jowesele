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
  "brown",
  "orange",
  "yellow",
  "lime",
  "cyan",
  "blue",
  "violet",
  "pink",
] as const;
export type GroupColor = (typeof groupColors)[number];

/** The same colours ordered by hue, for pickers. */
export const groupPalette: readonly GroupColor[] = [
  "rose",
  "pink",
  "plum",
  "violet",
  "indigo",
  "blue",
  "sky",
  "cyan",
  "teal",
  "sage",
  "lime",
  "yellow",
  "amber",
  "orange",
  "brown",
  "slate",
];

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

/** A group's tiles in their new order; `loose` are outside any subgroup. */
export const boardLayoutSchema = z.object({
  groupId: z.uuid().nullable(),
  subgroups: z
    .array(
      z.object({
        id: z.uuid(),
        invitationIds: z.array(z.uuid()).max(500),
      }),
    )
    .max(200),
  loose: z.array(z.uuid()).max(500),
});

export type BoardLayout = z.output<typeof boardLayoutSchema>;

export type InvitationGroupInput = z.input<typeof invitationGroupSchema>;
