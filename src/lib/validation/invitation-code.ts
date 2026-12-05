import { z } from "zod";
import { isWellFormedToken } from "@/lib/tokens";

/**
 * Code typed on the landing page. Accepts the bare 22-char token or a pasted
 * invitation link (…/g/<token>), and yields the token.
 */
export const invitationCodeSchema = z
  .string()
  .trim()
  .max(200)
  .transform((v) => v.match(/\/g\/([^/?#\s]+)/)?.[1] ?? v)
  .refine(isWellFormedToken);
