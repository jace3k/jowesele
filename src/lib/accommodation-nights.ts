import { formatIsoDay, warsawIsoDay } from "@/lib/dates";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

const addDays = (iso: string, n: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY_MS)
    .toISOString()
    .slice(0, 10);

/**
 * `accommodation_nights` holds the chosen nights as comma-separated
 * YYYY-MM-DD days (the evening the night starts). Older rows may hold
 * free text; those yield no dates.
 */
export const parseNights = (value: string | null | undefined): string[] =>
  (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => ISO_DAY.test(s));

export const serializeNights = (days: string[]) =>
  [...new Set(days)].sort().join(",");

/**
 * Nights a guest may pick: one day before the first event through one day
 * after the last (Europe/Warsaw calendar days, inclusive). A night is named
 * by the evening it starts.
 */
export const nightsWindow = (eventStarts: Date[]) =>
  nightsWindowFromDays(eventStarts.map(warsawIsoDay));

export function nightsWindowFromDays(eventDays: string[]): string[] {
  if (eventDays.length === 0) return [];
  const days = [...eventDays].sort();
  const first = addDays(days[0]!, -1);
  const last = addDays(days[days.length - 1]!, 1);
  const out: string[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Display text for the stored value; free text is shown as it is. */
export function describeNights(
  value: string | null | undefined,
): string | null {
  const days = parseNights(value);
  if (days.length > 0) return days.map(formatIsoDay).join(", ");
  return value?.trim() || null;
}
