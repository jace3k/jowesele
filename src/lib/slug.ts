/** ASCII file-name slug from a Polish name ("Łucja Żak" → "lucja-zak"). */
export function slugify(s: string, fallback = "zaproszenie"): string {
  return (
    s
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .replace(/[łŁ]/g, "l")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || fallback
  );
}
