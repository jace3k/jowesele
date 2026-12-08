import { z } from "zod";
import { pl } from "@/content/pl";

const t = pl.admin.dashboard.tasks;

/** Mark a household note handled (or back to open). */
export const noteHandledSchema = z.object({
  invitationId: z.uuid(),
  handled: z.boolean(),
});

/** The couple's own task, as entered in the dashboard form. */
export const taskInputSchema = z.object({
  title: z.string().trim().min(1, t.titleRequired).max(200),
  dueOn: z.iso.date().nullable(),
  assigneeId: z.uuid().nullable(),
});

export const taskIdSchema = z.uuid();

export const taskUpdateSchema = taskInputSchema.extend({ id: taskIdSchema });

export type TaskInput = z.infer<typeof taskInputSchema>;
