import { foldText } from "@/lib/text";

/**
 * Duplicate key for a song: folded title + artist, without version notes
 * ("(Remastered 2011)", "- Radio Edit"), "feat." credits, leading "the" and
 * punctuation. "Dancing Queen" by "ABBA" and "dancing queen (remaster)" by
 * "Abba" get the same key.
 */
function clean(s: string): string {
  return foldText(s)
    .replace(/[([{][^)\]}]*[)\]}]/g, " ")
    .replace(/\s[-–—]\s.*(remaster|edit|version|live|mix|wersja).*$/, " ")
    .replace(/\b(feat|ft|featuring)\b.*$/, " ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/^the /, "")
    .trim();
}

export function songKey(title: string, artist: string | null): string {
  return `${clean(title)}|${clean(artist ?? "")}`;
}
