"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { invalidatePhotoSettings } from "@/lib/photos/viewer";
import { generateToken } from "@/lib/tokens";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import { settingsSchema } from "@/lib/validation/settings";

export type SaveSettingsResult =
  { ok: true } | { ok: false; fields: Record<string, string> };

export async function saveSettings(
  input: unknown,
): Promise<SaveSettingsResult> {
  await requireAdmin();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fields: fieldErrors(parsed.error) };
  const { contacts, ...rest } = parsed.data;
  await db
    .update(settings)
    .set({ ...rest, contactPhones: contacts })
    .where(eq(settings.id, 1));
  invalidatePhotoSettings();
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Revokes the printed table QR: the old /w/[token] link stops working. */
export async function regenerateTableQrToken(): Promise<void> {
  await requireAdmin();
  await db
    .update(settings)
    .set({ tableQrToken: generateToken() })
    .where(eq(settings.id, 1));
  invalidatePhotoSettings();
  revalidatePath("/admin/ustawienia");
}
