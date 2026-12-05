"use server";

import { redirect } from "next/navigation";
import { invitationCodeSchema } from "@/lib/validation/invitation-code";

/**
 * Landing-page code entry: validates the typed code and hands off to the same
 * /g/[token] entry point the QR code uses (lookup + rate limit happen there).
 */
export async function openInvitation(formData: FormData) {
  const parsed = invitationCodeSchema.safeParse(formData.get("code") ?? "");
  if (!parsed.success) redirect("/?kod=blad#zaproszenie");
  redirect(`/g/${parsed.data}`);
}
