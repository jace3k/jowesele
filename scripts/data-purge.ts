import { pgClient } from "@/db";

/**
 * RODO: anonymize/delete guest personal data after the wedding.
 *   pnpm data:purge --dry-run
 *
 * TODO(rodo): implement. Planned behaviour (configurable via flags):
 *  - guests: null email/phone/opt-ins, keep first name + initial for stats
 *  - guest_preferences: null allergies/notes
 *  - invitation_logistics, notification_log.recipient: null free-text / contact data
 *  - optionally delete photos originals (keep derived) and guestbook author names
 *  - refuse to run before dataPurgeDay(settings.wedding_date) (src/lib/privacy.ts)
 *    unless --force; the privacy notice promises that date to guests
 */
console.info("[data-purge] not implemented yet (skeleton).");
await pgClient.end();
