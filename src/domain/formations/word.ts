export const DEFAULT_WORD = "PATCHES";
/** Longer than this and the letters get too few notes each to read. */
export const WORD_LIMIT = 10;

/**
 * Cleans up what a visitor asks the wall to say: upper case, letters, digits,
 * pictographs and a little punctuation, at most `WORD_LIMIT` characters.
 * Anything that leaves nothing behind falls back to the default.
 */
export function sanitizeWord(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^\p{L}\p{N}\p{Extended_Pictographic} !?&.'-]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  const clipped = Array.from(cleaned).slice(0, WORD_LIMIT).join("").trim();
  return clipped || DEFAULT_WORD;
}

/** Splits into lines of at most three characters, as evenly as possible. */
function stack(word: string): string[] {
  const letters = Array.from(word);
  const lineCount = Math.ceil(letters.length / 3);
  const base = Math.floor(letters.length / lineCount);
  const longer = letters.length % lineCount;
  const lines: string[] = [];
  let cursor = 0;
  for (let i = 0; i < lineCount; i++) {
    const size = base + (i < longer ? 1 : 0);
    lines.push(letters.slice(cursor, cursor + size).join(""));
    cursor += size;
  }
  return lines;
}

/**
 * How the word is set on the wall: one line on a wide frame, a stacked
 * poster on a tall one so the letters stay large.
 */
export function wordLines(word: string, aspect: number): string[] {
  if (aspect >= 0.8) return [word];
  return word.split(" ").filter(Boolean).flatMap(stack);
}
