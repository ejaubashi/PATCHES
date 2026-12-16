import { isNoteColorId, type NoteColorId } from "./palette.ts";

export type Memory = {
  slot: number;
  text: string;
  author: string;
  color: NoteColorId;
  date: string;
};

export const SLOT_COUNT = 87;
export const MEMORY_LIMITS = { text: 180, author: 24 } as const;
const PREFIX = "#m1.";

function isCalendarDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  // Date can silently roll February 30 into March. Compare the resulting UTC day.
  const day = new Date(value);
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value;
}

export function parseMemory(item: unknown): Memory | null {
  if (!item || typeof item !== "object" || Array.isArray(item)) return null;
  const { slot, text, author, color, date } = item as Record<string, unknown>;
  if (typeof slot !== "number" || !Number.isInteger(slot) || slot < 0 || slot >= SLOT_COUNT) return null;
  if (typeof text !== "string" || text.length > MEMORY_LIMITS.text || !text.trim()) return null;
  if (typeof author !== "string" || author.length > MEMORY_LIMITS.author) return null;
  if (!isNoteColorId(color) || !isCalendarDay(date)) return null;
  return { slot, text: text.trim(), author: author.trim(), color, date };
}

/** Restore the first valid memory for each window in storage order. */
export function parseMemories(input: unknown): Memory[] {
  if (!Array.isArray(input)) return [];
  const windows = new Map<number, Memory>();
  for (const item of input) {
    const memory = parseMemory(item);
    if (memory && !windows.has(memory.slot)) windows.set(memory.slot, memory);
    if (windows.size === SLOT_COUNT) break;
  }
  return [...windows.values()];
}

/** Anyone with the link can read the single memory in the URL fragment. */
export function encodeMemory(memory: Memory): string {
  const valid = parseMemory(memory);
  if (!valid) throw new TypeError("Invalid memory");
  const fields = [valid.slot, valid.text, valid.author, valid.color, valid.date];
  const bytes = new TextEncoder().encode(JSON.stringify(fields));
  const data = btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  return PREFIX + data;
}

export function decodeMemory(hash: string): Memory | null {
  // Limit untrusted input before decoding, even allowing fully JSON-escaped text.
  if (hash.length > 2000 || !hash.startsWith(PREFIX)) return null;
  const data = hash.slice(PREFIX.length);
  if (!/^[\w-]+$/.test(data)) return null;
  try {
    const raw = atob(data.replaceAll("-", "+").replaceAll("_", "/"));
    const bytes = Uint8Array.from(raw, (char) => char.charCodeAt(0));
    const fields: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!Array.isArray(fields) || fields.length !== 5) return null;
    const [slot, text, author, color, date] = fields;
    return parseMemory({ slot, text, author, color, date });
  } catch {
    return null;
  }
}
