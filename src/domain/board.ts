import { isNoteColorId, type NoteColorId } from "./palette.ts";
import type { Rng } from "./random.ts";
import { clamp } from "./math/scalar.ts";

export interface BoardNote {
  id: string;
  text: string;
  color: NoteColorId;
  /** Position as a 0-1 fraction of the free board area. */
  x: number;
  y: number;
  /** Degrees. */
  tilt: number;
  createdAt: number;
}

export const BOARD_LIMITS = { maxNotes: 14, maxChars: 72 } as const;

export function sanitizeNoteText(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, BOARD_LIMITS.maxChars);
}

/** Picks the candidate position farthest from every existing note. */
export function findOpenSpot(notes: readonly BoardNote[], rng: Rng, candidates = 16): { x: number; y: number } {
  let best = { x: rng(), y: rng() };
  let bestDistance = -1;
  for (let i = 0; i < candidates; i++) {
    const spot = { x: rng(), y: rng() };
    let nearest = Infinity;
    for (const note of notes) nearest = Math.min(nearest, Math.hypot(note.x - spot.x, note.y - spot.y));
    if (nearest > bestDistance) {
      best = spot;
      bestDistance = nearest;
    }
  }
  return best;
}

export interface NoteDraft {
  id: string;
  text: string;
  color: NoteColorId;
  now: number;
}

/** Returns the board with the draft stuck on, or `null` when the draft has no text. */
export function stickNote(notes: readonly BoardNote[], draft: NoteDraft, rng: Rng): BoardNote[] | null {
  const text = sanitizeNoteText(draft.text);
  if (!text) return null;
  const note: BoardNote = {
    id: draft.id,
    text,
    color: draft.color,
    ...findOpenSpot(notes, rng),
    tilt: (rng() - 0.5) * 12,
    createdAt: draft.now,
  };
  const next = [...notes, note];
  // Dragging changes display order, so age must come from the timestamp.
  if (next.length > BOARD_LIMITS.maxNotes) {
    const oldest = notes.reduce((a, b) => a.createdAt <= b.createdAt ? a : b);
    next.splice(next.indexOf(oldest), 1);
  }
  return next;
}

export function moveNote(notes: readonly BoardNote[], id: string, x: number, y: number): BoardNote[] {
  const moved = notes.find((note) => note.id === id);
  if (!moved) return [...notes];
  // Moving a note also brings it to the front.
  return [...notes.filter((note) => note.id !== id), { ...moved, x: clamp(x, 0, 1), y: clamp(y, 0, 1) }];
}

/** Swap two mobile grid slots without changing their freeform desktop coordinates. */
export function swapNotes(notes: readonly BoardNote[], id: string, target: string): BoardNote[] {
  const next = [...notes];
  const a = next.findIndex((note) => note.id === id);
  const b = next.findIndex((note) => note.id === target);
  if (a >= 0 && b >= 0) [next[a], next[b]] = [next[b], next[a]];
  return next;
}

export function peelNote(notes: readonly BoardNote[], id: string): BoardNote[] {
  return notes.filter((note) => note.id !== id);
}

/** Validates data read back from storage; anything malformed is dropped. */
export function parseBoardNotes(value: unknown): BoardNote[] {
  if (!Array.isArray(value)) return [];
  const notes: BoardNote[] = [];
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) continue;
    const { id, text, color, x, y, tilt, createdAt } = entry as Record<string, unknown>;
    if (typeof id !== "string" || typeof text !== "string" || !isNoteColorId(color)) continue;
    if (![x, y, tilt, createdAt].every((n) => typeof n === "number" && Number.isFinite(n))) continue;
    const clean = sanitizeNoteText(text);
    if (!clean) continue;
    notes.push({
      id,
      text: clean,
      color,
      x: clamp(x as number, 0, 1),
      y: clamp(y as number, 0, 1),
      tilt: clamp(tilt as number, -12, 12),
      createdAt: createdAt as number,
    });
  }
  return notes.slice(-BOARD_LIMITS.maxNotes);
}

export const SEED_NOTES: readonly BoardNote[] = [
  { id: "seed-1", text: "what if the wall was the website?", color: "yellow", x: 0.12, y: 0.14, tilt: -4, createdAt: 1 },
  { id: "seed-2", text: "ship it, then fix it", color: "pink", x: 0.62, y: 0.08, tilt: 5, createdAt: 2 },
  { id: "seed-3", text: "drink water", color: "cyan", x: 0.4, y: 0.46, tilt: -2, createdAt: 3 },
  { id: "seed-4", text: "call mum back", color: "green", x: 0.84, y: 0.5, tilt: 6, createdAt: 4 },
  { id: "seed-5", text: "less, but louder", color: "orange", x: 0.16, y: 0.74, tilt: 3, createdAt: 5 },
];
