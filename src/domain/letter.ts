import { isNoteColorId, type NoteColorId } from "./palette.ts";

export type Letter = {
  to: string;
  from: string;
  message: string;
  world: "city" | "coast" | "forest";
  color: NoteColorId;
};

// UTF-16 code units, matching the input and textarea maxlength attributes.
export const LETTER_LIMITS = { to: 24, from: 24, message: 180 } as const;
const PREFIX = "#v1.";

function readLetter(fields: unknown): Letter | null {
  if (!Array.isArray(fields) || fields.length !== 5) return null;
  const [to, from, message, world, color] = fields;
  if (typeof to !== "string" || to.length > LETTER_LIMITS.to) return null;
  if (typeof from !== "string" || from.length > LETTER_LIMITS.from) return null;
  if (typeof message !== "string" || message.length > LETTER_LIMITS.message || !message.trim()) return null;
  if (world !== "city" && world !== "coast" && world !== "forest") return null;
  if (!isNoteColorId(color)) return null;
  return { to: to.trim(), from: from.trim(), message: message.trim(), world, color };
}

/** URL fragments stay off the server. Anyone with the link can read the letter. */
export function encodeLetter({ to, from, message, world, color }: Letter): string {
  const letter = readLetter([to, from, message, world, color]);
  if (!letter) throw new TypeError("Invalid letter");
  const fields = [letter.to, letter.from, letter.message, letter.world, letter.color];
  const bytes = new TextEncoder().encode(JSON.stringify(fields));
  const data = btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  return PREFIX + data;
}

export function decodeLetter(hash: string): Letter | null {
  // Bound untrusted input before decoding, allowing even fully JSON-escaped text.
  if (hash.length > 2000 || !hash.startsWith(PREFIX)) return null;
  const data = hash.slice(PREFIX.length);
  if (!/^[\w-]+$/.test(data)) return null;
  try {
    const raw = atob(data.replaceAll("-", "+").replaceAll("_", "/"));
    const bytes = Uint8Array.from(raw, (char) => char.charCodeAt(0));
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return readLetter(JSON.parse(text));
  } catch {
    return null;
  }
}
