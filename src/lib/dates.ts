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

const weekdayFmt = new Intl.DateTimeFormat("pl-PL", {
  timeZone: APP_TIME_ZONE,
  weekday: "long",
});
const dayMonthFmt = new Intl.DateTimeFormat("pl-PL", {
  timeZone: APP_TIME_ZONE,
  day: "numeric",
  month: "long",
});

export const formatDate = (d: Date) => dateFmt.format(d);
/** e.g. "sobota" */
export const formatWeekday = (d: Date) => weekdayFmt.format(d);
/** e.g. "5 września" */
export const formatDayMonth = (d: Date) => dayMonthFmt.format(d);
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

/** Formats a date-only value (YYYY-MM-DD), e.g. "4 września 2027". */
export const formatIsoDay = (isoDate: string) =>
  formatDate(new Date(`${isoDate}T12:00:00Z`));

const offsetFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: APP_TIME_ZONE,
  timeZoneName: "longOffset",
});

/** Midnight in Europe/Warsaw at the start of `isoDate` (YYYY-MM-DD). */
export function warsawMidnight(isoDate: string): Date {
  const utc = Date.parse(`${isoDate}T00:00:00Z`);
  const name = offsetFmt
    .formatToParts(utc)
    .find((p) => p.type === "timeZoneName")?.value;
  const [, sign, hh = "0", mm = "0"] =
    /GMT([+-])(\d{2}):(\d{2})/.exec(name ?? "") ?? [];
  const offsetMin = (sign === "-" ? -1 : 1) * (+hh * 60 + +mm);
  return new Date(utc - offsetMin * 60_000);
}

/** `datetime-local` input value ("YYYY-MM-DDTHH:mm") for an instant, in Europe/Warsaw. */
export const toWarsawLocalInput = (d: Date) =>
  `${warsawIsoDay(d)}T${timeFmt.format(d)}`;

/** Inverse of `toWarsawLocalInput`; null when `value` is malformed. */
export function fromWarsawLocalInput(value: string): Date | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const [, day, hh, mm] = m;
  const date = warsawMidnight(day!);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(date.getTime() + (+hh! * 60 + +mm!) * 60_000);
}
