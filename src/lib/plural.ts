/** Polish plural forms: [one, few (2–4), many], e.g. ["dzień", "dni", "dni"]. */
export type PluralForms = readonly [string, string, string];

export function plural(n: number, [one, few, many]: PluralForms): string {
  if (n === 1) return one;
  const d = n % 10;
  const dd = n % 100;
  return d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? few : many;
}
