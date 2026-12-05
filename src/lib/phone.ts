import { parsePhoneNumberFromString } from "libphonenumber-js";

/** Normalize user input to E.164 (default region PL). Returns null when invalid. */
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const parsed = parsePhoneNumberFromString(trimmed, "PL");
  return parsed?.isValid() ? parsed.number : null;
}

/** Pretty format for display: +48 600 100 200 */
export function formatPhone(e164: string): string {
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164;
}
