/**
 * RODO retention, shared by the privacy notice (/prywatnosc) and the data
 * purge script: what the notice promises is what the purge enforces.
 * No `next/*` imports: CLI scripts use this too.
 */

/** Contact details, diet/allergies and RSVP notes are purged this long after the wedding. */
export const DATA_RETENTION_DAYS = 90;

/** First calendar day (YYYY-MM-DD) on which guest data may be purged. */
export function dataPurgeDay(weddingDate: string): string {
  const day = new Date(`${weddingDate}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + DATA_RETENTION_DAYS);
  return day.toISOString().slice(0, 10);
}
