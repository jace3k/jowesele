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
