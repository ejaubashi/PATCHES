import { NOTE_COLORS, hexToLinearRgb } from "../palette.ts";
import { createRng } from "../random.ts";
import { assignSlots, bakeFormation, createInstanceLayout, permute } from "./assign.ts";
import { gridFormation, pileFormation, scatterFormation, tunnelFormation, tunnelRadius } from "./shapes.ts";
import type { Formation, Viewport } from "./types.ts";
import { wordmarkFormation, type AlphaMask } from "./wordmark.ts";

export { CAMERA, viewportAt } from "./types.ts";
export type { Formation, Viewport } from "./types.ts";
export type { AlphaMask } from "./wordmark.ts";
export { TUNNEL } from "./shapes.ts";
export { DEFAULT_WORD, WORD_LIMIT, sanitizeWord, wordLines } from "./word.ts";

/** Index of each arrangement in `FormationSet.formations`. */
export const FORMATION = { scatter: 0, wordmark: 1, grid: 2, tunnel: 3, pile: 4 } as const;
export const FORMATION_COUNT = 5;

export interface FormationSet {
  count: number;
  view: Viewport;
  /** Instance-indexed, in `FORMATION` order. */
  formations: Formation[];
  /** Linear rgb per instance. */
  colors: Float32Array;
  /** Four random numbers per instance. */
  seeds: Float32Array;
  /** Pixel uv per instance for the grid display. */
  cells: Float32Array;
  grid: { cols: number; rows: number; cellSize: number };
  tunnelRadius: number;
  textCount: number;
}

export interface FormationSetInput {
  count: number;
  view: Viewport;
  mask: AlphaMask;
  seed: number;
  /** Height in CSS pixels, for fitting the title around the interface. */
  frameHeight?: number;
}

export function buildFormationSet({ count, view, mask, seed, frameHeight }: FormationSetInput): FormationSet {
  // Every formation draws from its own stream, so respelling the wordmark leaves the others exactly as they were.
  const stream = (index: number) => createRng(seed * 7919 + index);
  const layout = createInstanceLayout(
    count,
    NOTE_COLORS.map((color) => color.share),
  );

  const wordmark = wordmarkFormation(count, view, mask, stream(FORMATION.wordmark), frameHeight);
  const grid = gridFormation(count, view, stream(FORMATION.grid));
  const raw: Formation[] = [
    scatterFormation(count, view, stream(FORMATION.scatter)),
    wordmark,
    grid,
    tunnelFormation(count, view, stream(FORMATION.tunnel)),
    pileFormation(count, view, stream(FORMATION.pile)),
  ];

  let cells: Float32Array = new Float32Array(count * 2);
  const formations = raw.map((formation, index) => {
    const slotOf = assignSlots(formation.field, layout, stream(FORMATION_COUNT + index));
    if (formation === grid) cells = permute(grid.cell, slotOf, 2);
    return bakeFormation(formation, slotOf);
  });

  const palette = NOTE_COLORS.map((color) => hexToLinearRgb(color.hex));
  const colors = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  const rng = stream(FORMATION_COUNT * 2);
  for (let i = 0; i < count; i++) {
    colors.set(palette[layout.colorIndex[i]], i * 3);
    for (let k = 0; k < 4; k++) seeds[i * 4 + k] = rng();
  }

  return {
    count,
    view,
    formations,
    colors,
    seeds,
    cells,
    grid: { cols: grid.cols, rows: grid.rows, cellSize: grid.cellSize },
    tunnelRadius: tunnelRadius(view),
    textCount: wordmark.textCount,
  };
}
