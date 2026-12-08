import { rm } from "node:fs/promises";
import { and, isNotNull, ne, or, sql } from "drizzle-orm";
import { db, pgClient } from "@/db";
import {
  crewMembers,
  guestPreferences,
  guests,
  invitationLogistics,
  invitations,
  notificationLog,
  photos,
} from "@/db/schema";
import { warsawIsoDay } from "@/lib/dates";
import { DATA_RETENTION_DAYS, dataPurgeDay } from "@/lib/privacy";
import { resolveUploadPath } from "@/lib/storage";

/**
 * RODO: anonymize guest personal data after the wedding, as promised on
 * /prywatnosc (src/lib/privacy.ts holds the retention period).
 *
 *   pnpm data:purge                      dry run: counts what would change
 *   pnpm data:purge --apply              purge (refused before the purge day)
 *   pnpm data:purge --apply --force      purge before the purge day
 *     --originals   also delete photo originals (EXIF, maybe GPS) that have a
 *                   processed display copy; the copy becomes the "original"
 *     --crew        also clear helpers' phone, e-mail and admin notes
 * Production: docker compose run --rm wesele-app node dist/data-purge.mjs [flags]
 *
 * Always purged: guest e-mail/phone/consents, last name → initial, diet →
 * standard, allergies and preference notes, RSVP notes, the couple's household
 * notes, the whole notification_log. Kept as keepsakes: first names, RSVP
 * answers, photos, guestbook entries, song requests. Idempotent: a second run
 * changes nothing. Data also lives on in backups until restic prunes them.
 */
const known = new Set([
  "--apply",
  "--force",
  "--originals",
  "--crew",
  "--dry-run",
]);
const flags = new Set(process.argv.slice(2));
const unknown = [...flags].filter((f) => !known.has(f));
if (unknown.length > 0) {
  console.error(`[data-purge] unknown flag(s): ${unknown.join(" ")}`);
  process.exit(2);
}
const apply = flags.has("--apply") && !flags.has("--dry-run");

const settings = await db.query.settings.findFirst({
  columns: { weddingDate: true },
});
if (!settings) {
  console.error("[data-purge] no settings row; nothing to do.");
  await pgClient.end();
  process.exit(1);
}

const purgeDay = dataPurgeDay(settings.weddingDate);
const today = warsawIsoDay(new Date());
const early = today < purgeDay;
console.info(
  `[data-purge] wedding ${settings.weddingDate}, purge day ${purgeDay} (+${DATA_RETENTION_DAYS} days), today ${today}`,
);
if (apply && early && !flags.has("--force")) {
  console.error(
    `[data-purge] refusing to purge before ${purgeDay}. Pass --force to purge now.`,
  );
  await pgClient.end();
  process.exit(1);
}

/** Thrown inside the transaction to roll a dry run back. */
class DryRun extends Error {}

const counts: [string, number][] = [];
/** Original files to delete once the transaction has committed. */
let orphanedOriginals: string[] = [];

try {
  await db.transaction(async (tx) => {
    const count = (label: string, rows: unknown[]) =>
      counts.push([label, rows.length]);

    count(
      "guests: contact details and consents",
      await tx
        .update(guests)
        .set({
          email: null,
          phoneE164: null,
          emailOptIn: false,
          smsOptIn: false,
          smsOptInAt: null,
        })
        .where(
          or(
            isNotNull(guests.email),
            isNotNull(guests.phoneE164),
            guests.emailOptIn,
            guests.smsOptIn,
            isNotNull(guests.smsOptInAt),
          ),
        )
        .returning({ id: guests.id }),
    );

    // "Kowalska" → "K."; already shortened names are left alone.
    count(
      "guests: last name shortened to an initial",
      await tx
        .update(guests)
        .set({ lastName: sql`left(${guests.lastName}, 1) || '.'` })
        .where(
          and(ne(guests.lastName, ""), sql`${guests.lastName} !~ '^.\\.$'`),
        )
        .returning({ id: guests.id }),
    );

    count(
      "guest preferences: diet, allergies, notes",
      await tx
        .update(guestPreferences)
        .set({ diet: "standard", allergies: null, notes: null })
        .where(
          or(
            ne(guestPreferences.diet, "standard"),
            isNotNull(guestPreferences.allergies),
            isNotNull(guestPreferences.notes),
          ),
        )
        .returning({ id: guestPreferences.guestId }),
    );

    count(
      "households: RSVP notes",
      await tx
        .update(invitationLogistics)
        .set({ notes: null, notesUpdatedAt: null, notesHandledAt: null })
        .where(
          or(
            isNotNull(invitationLogistics.notes),
            isNotNull(invitationLogistics.notesUpdatedAt),
            isNotNull(invitationLogistics.notesHandledAt),
          ),
        )
        .returning({ id: invitationLogistics.invitationId }),
    );

    count(
      "households: the couple's notes",
      await tx
        .update(invitations)
        .set({ notesAdmin: null })
        .where(isNotNull(invitations.notesAdmin))
        .returning({ id: invitations.id }),
    );

    count(
      "notification log entries",
      await tx.delete(notificationLog).returning({ id: notificationLog.id }),
    );

    if (flags.has("--crew")) {
      count(
        "helpers: phone, e-mail, notes",
        await tx
          .update(crewMembers)
          .set({ phone: null, email: null, adminNote: null })
          .where(
            or(
              isNotNull(crewMembers.phone),
              isNotNull(crewMembers.email),
              isNotNull(crewMembers.adminNote),
            ),
          )
          .returning({ id: crewMembers.id }),
      );
    }

    if (flags.has("--originals")) {
      // The display copy (EXIF stripped) takes the original's place, so the
      // admin download and ZIP keep working.
      const rows = await tx
        .select({ id: photos.id, originalPath: photos.originalPath })
        .from(photos)
        .where(
          and(
            sql`${photos.status} = 'ready'`,
            isNotNull(photos.displayPath),
            ne(photos.originalPath, photos.displayPath),
          ),
        )
        .for("update");
      await tx
        .update(photos)
        .set({
          originalPath: sql`${photos.displayPath}`,
          mime: "image/webp",
        })
        .where(
          and(
            sql`${photos.status} = 'ready'`,
            isNotNull(photos.displayPath),
            ne(photos.originalPath, photos.displayPath),
          ),
        );
      count("photos: originals replaced by the display copy", rows);
      orphanedOriginals = rows.map((r) => r.originalPath);
    }

    if (!apply) throw new DryRun();
  });
} catch (e) {
  if (!(e instanceof DryRun)) {
    await pgClient.end();
    throw e;
  }
}

for (const [label, n] of counts)
  console.info(`  ${String(n).padStart(5)}  ${label}`);

if (apply) {
  let failed = 0;
  for (const rel of orphanedOriginals) {
    const abs = resolveUploadPath(rel);
    try {
      if (abs) await rm(abs, { force: true });
    } catch (e) {
      failed++;
      console.warn(`[data-purge] could not delete ${rel}:`, e);
    }
  }
  if (orphanedOriginals.length > 0) {
    console.info(
      `[data-purge] deleted ${orphanedOriginals.length - failed} original file(s)`,
    );
  }
  console.info(
    "[data-purge] done. Backups keep older copies until restic prunes them.",
  );
} else {
  console.info(
    `[data-purge] dry run, nothing changed.${early ? ` Before ${purgeDay} --apply also needs --force.` : ""} Re-run with --apply to purge.`,
  );
}

await pgClient.end();
