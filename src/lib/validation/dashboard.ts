import { z } from "zod";
import { pl } from "@/content/pl";

const t = pl.admin.dashboard.tasks;

/** Mark a household note handled (or back to open). */
export const noteHandledSchema = z.object({
  invitationId: z.uuid(),
  handled: z.boolean(),
  /**
   * The note's `notes_updated_at` the admin saw (ISO, null = no date). The
   * update applies only if it is unchanged, so a note the guest edited after
   * the page loaded is never marked handled unread.
   */
  seenUpdatedAt: z.iso.datetime({ offset: true }).nullable(),
});

/** Tick a task off or put it back. */
export const taskDoneSchema = z.object({
  id: z.uuid(),
  done: z.boolean(),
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
