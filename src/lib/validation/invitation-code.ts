import { z } from "zod";
import { isWellFormedToken, normalizeInvitationCode } from "@/lib/tokens";

/**
 * Code typed on the landing page. Accepts the bare 6-char code (any case) or a pasted
 * invitation link (…/g/<token>), and yields the normalized (uppercase) code.
 */
export const invitationCodeSchema = z
  .string()
  .trim()
  .max(200)
  .transform((v) =>
    normalizeInvitationCode(v.match(/\/g\/([^/?#\s]+)/)?.[1] ?? v),
  )
  .refine(isWellFormedToken);
