"use server";

import { revalidatePath } from "next/cache";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { enqueueMany } from "@/jobs/boss";
import { findBroadcastTargets } from "@/lib/admin/notifications";
import { requireAdmin } from "@/lib/auth/session";
import {
  loadNotificationContext,
  renderEmail,
  renderSms,
} from "@/lib/notifications/messages";
import { smsTextAsSent } from "@/lib/notifications/service";
import { smsSegments } from "@/lib/sms/segments";
import { broadcastSchema } from "@/lib/validation/notifications";

export type BroadcastPreview =
  | {
      ok: true;
      counts: { email: number; sms: number; households: number };
      /** Whose data fills the preview (first recipient); null = nobody. */
      sampleName: string | null;
      email: { subject: string; html: string } | null;
      sms: {
        text: string;
        length: number;
        segments: number;
        encoding: "gsm7" | "ucs2";
      } | null;
    }
  | { ok: false; error: string };

/** Recipient counts plus the message as the first recipient would get it. */
export async function previewBroadcast(
  input: unknown,
): Promise<BroadcastPreview> {
  await requireAdmin();
  const parsed = broadcastSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]!.message };
  }
  const { template } = parsed.data;
  const { targets, counts } = await findBroadcastTargets(parsed.data);

  const first = targets[0];
  const ctx = first ? await loadNotificationContext(first.guestId) : null;
  if (!ctx) {
    return { ok: true, counts, sampleName: null, email: null, sms: null };
  }
  const sample = ctx.invitation.displayName;
  const email = counts.email > 0 ? await renderEmail(template, ctx) : null;
  const smsText =
    counts.sms > 0 ? smsTextAsSent(renderSms(template, ctx)) : null;

  return {
    ok: true,
    counts,
    sampleName: sample,
    email: email && { subject: email.subject, html: email.html },
    sms: smsText ? { text: smsText, ...smsSegments(smsText) } : null,
  };
}

export type SendBroadcastResult =
  { ok: true; queued: number } | { ok: false; error: string };

/** Queues one notification.send per recipient and channel. */
export async function sendBroadcast(
  input: unknown,
): Promise<SendBroadcastResult> {
  await requireAdmin();
  const parsed = broadcastSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]!.message };
  }
  const settings = await db.query.settings.findFirst({
    columns: { notificationsEnabled: true },
  });
  if (!settings?.notificationsEnabled) {
    return { ok: false, error: pl.admin.notifications.disabled };
  }
  const { template } = parsed.data;
  const { targets } = await findBroadcastTargets(parsed.data);
  await enqueueMany(
    "notification.send",
    targets.map((t) => ({
      channel: t.channel,
      guestId: t.guestId,
      template,
      params: {},
    })),
  );
  revalidatePath("/admin/powiadomienia");
  return { ok: true, queued: targets.length };
}
