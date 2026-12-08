import { pgClient } from "@/db";
import { getBoss } from "@/jobs/boss";
import { jobs } from "@/jobs/definitions";
import { sendNotification } from "@/jobs/notification-send";
import { processPhoto } from "@/jobs/photo-process";
import {
  fanOutRsvpConfirmation,
  sendRsvpReminders,
} from "@/jobs/rsvp-notifications";
import { APP_TIME_ZONE } from "@/lib/dates";
import { env } from "@/lib/env";

/**
 * Background worker: separate container, same image as the app
 * (`node dist/worker.mjs`). Locally: `pnpm worker`.
 */
async function main() {
  const boss = await getBoss();

  await boss.work(
    "photo.process",
    // Keep the VPS responsive on the wedding day.
    {
      localConcurrency: env.PHOTO_WORKER_CONCURRENCY,
      batchSize: 1,
      includeMetadata: true,
    },
    async ([job]) => {
      if (!job) return;
      await processPhoto(jobs["photo.process"].schema.parse(job.data), {
        final: job.retryCount >= job.retryLimit,
      });
    },
  );

  await boss.work(
    "notification.send",
    { localConcurrency: 2, batchSize: 1 },
    async ([job]) => {
      if (job)
        await sendNotification(
          jobs["notification.send"].schema.parse(job.data),
        );
    },
  );

  await boss.work("rsvp.confirmation", { batchSize: 1 }, async ([job]) => {
    if (job)
      await fanOutRsvpConfirmation(
        jobs["rsvp.confirmation"].schema.parse(job.data),
      );
  });

  await boss.work("rsvp.reminders", { batchSize: 1 }, async () => {
    await sendRsvpReminders();
  });
  // Daily, mid-morning Warsaw time: a polite hour for an SMS.
  await boss.schedule("rsvp.reminders", "0 10 * * *", null, {
    tz: APP_TIME_ZONE,
  });

  console.info("[worker] started");

  const shutdown = async (signal: string) => {
    console.info(`[worker] ${signal}, shutting down`);
    await boss.stop({ graceful: true, timeout: 30_000 });
    await pgClient.end({ timeout: 5 });
    process.exit(0);
  };
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

main().catch((err) => {
  console.error("[worker] fatal", err);
  process.exit(1);
});
