import { z } from "zod";

/**
 * Guestbook schemas shared by the guest/admin forms (UX only) and the Server
 * Actions (authoritative).
 */

export const GUESTBOOK_PROMPTS = [
  "wish",
  "advice",
  "memory",
  "future",
  "song",
] as const;
export type GuestbookPrompt = (typeof GUESTBOOK_PROMPTS)[number];

export const AUTHOR_MAX = 80;
export const MESSAGE_MAX = 2000;
export const REPLY_MAX = 1000;
/** Max entries one household may write (table sessions: rate limit only). */
export const MAX_ENTRIES_PER_INVITATION = 10;
/** Guests may edit or delete an entry while pending or this long after writing. */
export const EDIT_WINDOW_MS = 30 * 60 * 1000;

/** Signature pad size; path coordinates are integers inside this box. */
export const SIGNATURE_W = 600;
export const SIGNATURE_H = 200;
const SIGNATURE_MAX = 20_000;
/** Strokes as "M x y L x y …", integers only: safe to render as an SVG path. */
const SIGNATURE_RE = /^(?:M\d{1,3} \d{1,3}(?:L\d{1,3} \d{1,3})*)+$/;

export const signatureSchema = z
  .string()
  .max(SIGNATURE_MAX, "Podpis jest zbyt złożony")
  .regex(SIGNATURE_RE, "Nieprawidłowy podpis")
  .nullable()
  .catch(null);

const authorName = z
  .string()
  .trim()
  .min(1, "Podaj imię lub podpis")
  .max(AUTHOR_MAX, `Maksymalnie ${AUTHOR_MAX} znaków`);

const message = z
  .string()
  .trim()
  .min(3, "Napisz kilka słów")
  .max(MESSAGE_MAX, `Maksymalnie ${MESSAGE_MAX} znaków`);

export const guestEntrySchema = z.object({
  authorName,
  message,
  prompt: z.enum(GUESTBOOK_PROMPTS).nullable().catch(null),
  signature: signatureSchema,
  /** Time capsule: the couple reads it on the first anniversary. */
  capsule: z.boolean().catch(false),
});
export type GuestEntryInput = z.input<typeof guestEntrySchema>;

export const guestEntryUpdateSchema = z.object({
  id: z.uuid(),
  authorName,
  message,
  signature: signatureSchema,
});

export const adminEntrySchema = z.object({
  authorName,
  message,
  signature: signatureSchema,
  approved: z.boolean().catch(true),
});

export const replySchema = z.object({
  id: z.uuid(),
  reply: z
    .string()
    .trim()
    .max(REPLY_MAX, `Maksymalnie ${REPLY_MAX} znaków`)
    .transform((s) => s || null),
});

export const entryIdSchema = z.uuid();
export const entryIdsSchema = z.array(entryIdSchema).min(1).max(200);

export const ADMIN_GUESTBOOK_FILTERS = [
  "pending",
  "approved",
  "hidden",
  "sealed",
  "all",
] as const;
export type AdminGuestbookFilter = (typeof ADMIN_GUESTBOOK_FILTERS)[number];

export const wallPageSchema = z.number().int().min(1).max(1000);
