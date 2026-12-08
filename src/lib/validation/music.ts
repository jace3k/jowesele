import { z } from "zod";
import { parseSongLink, type SongLink } from "@/lib/music/links";

/**
 * Music schemas shared by the guest/admin forms (UX only) and the Server
 * Actions (authoritative). Links are parsed here into platform + id.
 */

export const TITLE_MAX = 120;
export const ARTIST_MAX = 120;
export const NAME_MAX = 80;
export const DEDICATION_MAX = 280;
/** Admin notes may be longer (merged requests join their dedications). */
export const DEDICATION_ADMIN_MAX = 1000;
export const NOTE_MAX = 200;
export const LABEL_MAX = 60;
export const LINK_MAX = 500;
export const REQUEST_LIMIT_MAX = 50;

export const SONG_KINDS = ["request", "must_play", "do_not_play"] as const;
export type SongKind = (typeof SONG_KINDS)[number];
/** What guests may submit (the must-play list is the couple's). */
export const GUEST_SONG_KINDS = ["request", "do_not_play"] as const;

export const DJ_STATUSES = ["new", "planned", "played", "rejected"] as const;
export type DjStatus = (typeof DJ_STATUSES)[number];

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksymalnie ${max} znaków`)
    .transform((s) => s || null);

const title = z
  .string()
  .trim()
  .min(1, "Podaj tytuł utworu")
  .max(TITLE_MAX, `Maksymalnie ${TITLE_MAX} znaków`);

/** "" → null; anything else must be a single track on a supported platform. */
export const songLinkSchema = z
  .string()
  .trim()
  .max(LINK_MAX, "Link jest za długi")
  .transform((v, ctx): SongLink | null => {
    if (!v) return null;
    const link = parseSongLink(v);
    if (!link) {
      ctx.addIssue({
        code: "custom",
        message:
          "Wklej link do jednego utworu ze Spotify, YouTube, Tidala lub Apple Music",
      });
      return z.NEVER;
    }
    return link;
  });

export const guestSongSchema = z.object({
  kind: z.enum(GUEST_SONG_KINDS).catch("request"),
  title,
  artist: optional(ARTIST_MAX),
  link: songLinkSchema,
  dedication: optional(DEDICATION_MAX),
  /** Table-QR guests sign their request; households are known. */
  requesterName: optional(NAME_MAX),
});
export type GuestSongInput = z.input<typeof guestSongSchema>;

export const adminSongSchema = z.object({
  kind: z.enum(SONG_KINDS),
  title,
  artist: optional(ARTIST_MAX),
  link: songLinkSchema,
  dedication: optional(DEDICATION_ADMIN_MAX),
  requesterName: optional(NAME_MAX),
});
export type AdminSongInput = z.input<typeof adminSongSchema>;

export const adminSongUpdateSchema = adminSongSchema.extend({ id: z.uuid() });

export const momentSchema = z.object({
  id: z.uuid().nullable(),
  label: z
    .string()
    .trim()
    .min(1, "Podaj nazwę momentu")
    .max(LABEL_MAX, `Maksymalnie ${LABEL_MAX} znaków`),
  title: optional(TITLE_MAX),
  artist: optional(ARTIST_MAX),
  link: songLinkSchema,
  note: optional(NOTE_MAX),
  surprise: z.boolean(),
});
export type MomentInput = z.input<typeof momentSchema>;

export const songIdSchema = z.uuid();
export const songIdsSchema = z.array(songIdSchema).min(1).max(500);
export const djStatusSchema = z.enum(DJ_STATUSES);

export const ADMIN_SONG_FILTERS = [
  "pending",
  "approved",
  "hidden",
  "duplicates",
  "all",
] as const;
export type AdminSongFilter = (typeof ADMIN_SONG_FILTERS)[number];

export const ADMIN_SONG_SORTS = ["votes", "newest", "title"] as const;
export type AdminSongSort = (typeof ADMIN_SONG_SORTS)[number];

export const listPageSchema = z.number().int().min(1).max(1000);
