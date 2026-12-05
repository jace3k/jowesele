/** Dates are stored in UTC and always displayed in Europe/Warsaw, Polish format. */
export const APP_TIME_ZONE = "Europe/Warsaw";

const dateFmt = new Intl.DateTimeFormat("pl-PL", {
  timeZone: APP_TIME_ZONE,
  day: "numeric",
  month: "long",
  year: "numeric",
});
const timeFmt = new Intl.DateTimeFormat("pl-PL", {
  timeZone: APP_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});
const dateTimeFmt = new Intl.DateTimeFormat("pl-PL", {
  timeZone: APP_TIME_ZONE,
  dateStyle: "long",
  timeStyle: "short",
});

export const formatDate = (d: Date) => dateFmt.format(d);
export const formatTime = (d: Date) => timeFmt.format(d);
export const formatDateTime = (d: Date) => dateTimeFmt.format(d);

const isoDayFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar day (YYYY-MM-DD) of `now` in Europe/Warsaw. */
export const warsawIsoDay = (now: Date) => isoDayFmt.format(now);

/**
 * Whole calendar days from today (Europe/Warsaw) until `isoDate` (YYYY-MM-DD).
 * 0 on the day itself, negative once it has passed.
 */
export function daysUntil(isoDate: string, now: Date = new Date()): number {
  const target = Date.parse(`${isoDate}T00:00:00Z`);
  const today = Date.parse(`${warsawIsoDay(now)}T00:00:00Z`);
  return Math.round((target - today) / 86_400_000);
}

/** Formats a date-only value (YYYY-MM-DD), e.g. "19 czerwca 2027". */
export const formatIsoDay = (isoDate: string) =>
  formatDate(new Date(`${isoDate}T12:00:00Z`));
