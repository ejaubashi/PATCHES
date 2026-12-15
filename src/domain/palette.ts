export const NOTE_COLOR_IDS = ["yellow", "green", "cyan", "violet", "pink", "orange"] as const;

export type NoteColorId = (typeof NOTE_COLOR_IDS)[number];

export interface NoteColor {
  id: NoteColorId;
  label: string;
  hex: string;
  /** Fraction of the wall printed in this colour. */
  share: number;
}

/**
 * Fluorescent stock, ordered around the spectrum so neighbouring colour bands
 * on the wall always sit next to a harmonious hue.
 */
export const NOTE_COLORS: readonly NoteColor[] = [
  { id: "yellow", label: "Canary", hex: "#E9FF2F", share: 0.26 },
  { id: "green", label: "Acid", hex: "#3BFF8F", share: 0.14 },
  { id: "cyan", label: "Ice", hex: "#22E3FF", share: 0.14 },
  { id: "violet", label: "Ultra", hex: "#9F6BFF", share: 0.12 },
  { id: "pink", label: "Hot", hex: "#FF3CA0", share: 0.2 },
  { id: "orange", label: "Flare", hex: "#FF7A1C", share: 0.14 },
];

export function isNoteColorId(value: unknown): value is NoteColorId {
  return typeof value === "string" && (NOTE_COLOR_IDS as readonly string[]).includes(value);
}

export function noteColor(id: NoteColorId): NoteColor {
  const color = NOTE_COLORS.find((entry) => entry.id === id);
  if (!color) throw new Error(`Unknown note colour: ${id}`);
  return color;
}

/** Splits `total` across `shares` with the largest-remainder method, so counts always sum to `total`. */
export function allocateCounts(total: number, shares: readonly number[]): number[] {
  const sum = shares.reduce((acc, share) => acc + share, 0);
  const exact = shares.map((share) => (share / sum) * total);
  const counts = exact.map(Math.floor);
  let remaining = total - counts.reduce((acc, count) => acc + count, 0);
  const order = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; remaining > 0; i = (i + 1) % order.length, remaining--) {
    counts[order[i].index]++;
  }
  return counts;
}

function srgbToLinear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
}

/** `#RRGGBB` to linear-light RGB, the space the wall shader works in. */
export function hexToLinearRgb(hex: string): [number, number, number] {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) throw new Error(`Expected #RRGGBB, received: ${hex}`);
  const value = parseInt(match[1], 16);
  return [
    srgbToLinear(((value >> 16) & 255) / 255),
    srgbToLinear(((value >> 8) & 255) / 255),
    srgbToLinear((value & 255) / 255),
  ];
}
