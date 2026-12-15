import { smoothstep } from "../math/scalar.ts";
import { hash1 } from "../random.ts";

export const SIGNAL_IDS = ["wave", "rain", "clock", "draw", "mirror"] as const;
export type SignalId = (typeof SIGNAL_IDS)[number];

export const SIGNAL_LABELS: Record<SignalId, string> = {
  wave: "Wave",
  rain: "Rain",
  clock: "Clock",
  draw: "Draw",
  mirror: "Mirror",
};

export function isSignalId(value: unknown): value is SignalId {
  return typeof value === "string" && (SIGNAL_IDS as readonly string[]).includes(value);
}

/** Two drifting sine fields multiplied into slow interference bands. */
export function waveSignal(col: number, row: number, time: number): number {
  const x = col * 0.22;
  const y = row * 0.26;
  const a = Math.sin(x + time * 1.1 + Math.sin(y * 0.7 + time * 0.4) * 1.3);
  const b = Math.cos(y * 1.2 - time * 0.8 + Math.cos(x * 0.5 - time * 0.3));
  return smoothstep(0.15, 0.8, a * b * 0.5 + 0.5);
}

/** Streaks falling down each column at their own pace. */
export function rainSignal(col: number, row: number, rows: number, time: number): number {
  const speed = 5 + hash1(col, 1) * 9;
  const tail = 5 + hash1(col, 2) * 8;
  const cycle = rows + tail + hash1(col, 3) * rows;
  const head = (time * speed + hash1(col, 4) * cycle) % cycle;
  const distance = head - row;
  return distance >= 0 && distance < tail ? Math.pow(1 - distance / tail, 1.5) : 0;
}

const DIGITS = [
  "111101101101111",
  "010110010010111",
  "111001111100111",
  "111001111001111",
  "101101111001001",
  "111100111001111",
  "111100111101111",
  "111001010010010",
  "111101111101111",
  "111101111001111",
] as const;

const GLYPH_W = 3;
const GLYPH_H = 5;

/** Bitmap of the time, scaled to fill the grid. Narrow grids stack hours over minutes. */
export function renderClock(cols: number, rows: number, hours: number, minutes: number, colon: boolean): Uint8Array {
  const bitmap = new Uint8Array(cols * rows);
  const digits = [Math.floor(hours / 10) % 10, hours % 10, Math.floor(minutes / 10) % 10, minutes % 10];
  const stacked = cols < 34;
  const width = stacked ? GLYPH_W * 2 + 1 : GLYPH_W * 4 + 5;
  const height = stacked ? GLYPH_H * 2 + 2 : GLYPH_H;
  // Fill the width, but leave the lower part of the wall free for the caption note.
  const scale = Math.max(1, Math.floor(Math.min((cols - 2) / width, (rows * 0.55) / height)));
  const left = Math.floor((cols - width * scale) / 2);
  // Sit high on the wall so the caption note below never covers the digits.
  const top = Math.max(1, Math.floor((rows - height * scale) * (stacked ? 0.2 : 0.15)));

  const plot = (px: number, py: number) => {
    for (let dy = 0; dy < scale; dy++) {
      for (let dx = 0; dx < scale; dx++) {
        const col = left + px * scale + dx;
        const row = top + py * scale + dy;
        if (col >= 0 && col < cols && row >= 0 && row < rows) bitmap[row * cols + col] = 1;
      }
    }
  };
  const glyph = (digit: number, ox: number, oy: number) => {
    for (let y = 0; y < GLYPH_H; y++) {
      for (let x = 0; x < GLYPH_W; x++) {
        if (DIGITS[digit][y * GLYPH_W + x] === "1") plot(ox + x, oy + y);
      }
    }
  };

  if (stacked) {
    glyph(digits[0], 0, 0);
    glyph(digits[1], 4, 0);
    glyph(digits[2], 0, 7);
    glyph(digits[3], 4, 7);
  } else {
    glyph(digits[0], 0, 0);
    glyph(digits[1], 4, 0);
    glyph(digits[2], 10, 0);
    glyph(digits[3], 14, 0);
    if (colon) {
      plot(8, 1);
      plot(8, 3);
    }
  }
  return bitmap;
}
