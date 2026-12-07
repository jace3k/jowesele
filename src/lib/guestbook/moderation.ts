import { foldText } from "@/lib/text";

/**
 * Light profanity check (Polish + English stems). Not a filter: a match only
 * marks the entry `flagged`, which keeps it pending until the couple looks.
 */
const STEMS = [
  "kurw",
  "chuj",
  "huj",
  "pierdol",
  "pierdal",
  "jeb",
  "pizd",
  "skurw",
  "cipa",
  "cipk",
  "dziwk",
  "fuck",
  "shit",
  "bitch",
  "cunt",
];

/** Undo common letter swaps ("k0rwa", "j3b") before matching. */
function normalize(s: string): string {
  return foldText(s)
    .replace(/0/g, "o")
    .replace(/[1!|]/g, "i")
    .replace(/3/g, "e")
    .replace(/[4@]/g, "a")
    .replace(/[5$]/g, "s")
    .replace(/[^a-z]+/g, " ");
}

export function looksOffensive(...texts: string[]): boolean {
  const words = normalize(texts.join(" ")).split(" ");
  return words.some((w) =>
    STEMS.some((stem) =>
      // Short stems match word starts only ("huj" but not "chlujący"-like words).
      stem.length <= 3 ? w.startsWith(stem) : w.includes(stem),
    ),
  );
}
