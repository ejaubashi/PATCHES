import { clamp, fract } from "../math/scalar.ts";
import { quatFromAxisAngle, quatFromBasis, quatFromEuler, quatMultiply } from "../math/quat.ts";
import { fbm, type Rng } from "../random.ts";
import { CAMERA, createFormation, writeSlot, type Formation, type Viewport } from "./types.ts";

const TAU = Math.PI * 2;
const GOLDEN_ANGLE = 2.399963229728653;

/** Tunnel extent along z. `head` sits behind the camera so the tube has no visible start. */
export const TUNNEL = { length: 112, head: 18, travel: 64 } as const;

/** Loose shell around and behind the camera: every note starts off-screen. */
export function scatterFormation(count: number, view: Viewport, rng: Rng): Formation {
  const formation = createFormation(count);
  for (let i = 0; i < count; i++) {
    const angle = rng() * TAU;
    const radius = view.width * (0.75 + rng() * 1.3) + 2;
    writeSlot(
      formation,
      i,
      [Math.cos(angle) * radius, Math.sin(angle) * radius * 0.8, 5 + rng() * 22],
      quatFromEuler((rng() - 0.5) * 4, (rng() - 0.5) * 4, rng() * TAU),
      0.3 + rng() * 0.3,
      rng(),
    );
  }
  return formation;
}

export interface GridFormation extends Formation {
  cols: number;
  rows: number;
  cellSize: number;
  /** uv of the pixel each slot displays */
  cell: Float32Array;
}

/** The wall as a display: a full-bleed grid where every note is one pixel. */
export function gridFormation(count: number, view: Viewport, rng: Rng): GridFormation {
  const aspect = view.width / view.height;
  const cols = clamp(Math.round(Math.sqrt(count * aspect)), 1, count);
  const rows = Math.max(1, Math.floor(count / cols));
  const cellSize = Math.max(view.width / cols, view.height / rows) * 1.03;
  const formation = createFormation(count);
  const cell = new Float32Array(count * 2);
  const noiseSeed = Math.floor(rng() * 1000);

  for (let i = 0; i < count; i++) {
    const stacked = i >= cols * rows;
    const host = stacked ? Math.floor(rng() * cols * rows) : i;
    const col = host % cols;
    const row = Math.floor(host / cols);
    const jitter = stacked ? 0.3 : 0.05;
    const x = (col - (cols - 1) / 2 + (rng() - 0.5) * jitter) * cellSize;
    const y = ((rows - 1) / 2 - row + (rng() - 0.5) * jitter) * cellSize;
    writeSlot(
      formation,
      i,
      [x, y, stacked ? 0.07 + rng() * 0.03 : rng() * 0.05],
      quatFromAxisAngle([0, 0, 1], (rng() - 0.5) * (stacked ? 0.7 : 0.12)),
      cellSize * 1.05,
      fbm(x * 0.2, y * 0.2, noiseSeed),
    );
    cell[i * 2] = (col + 0.5) / cols;
    cell[i * 2 + 1] = (row + 0.5) / rows;
  }
  return { ...formation, cols, rows, cellSize, cell };
}

export function tunnelRadius(view: Viewport): number {
  return clamp(view.width * 0.26, 1.7, 3.4);
}

/** A tube of notes facing inward, flown through along -z. */
export function tunnelFormation(count: number, view: Viewport, rng: Rng): Formation {
  const formation = createFormation(count);
  const radius = tunnelRadius(view);
  for (let i = 0; i < count; i++) {
    const z = TUNNEL.head - ((i + rng()) / count) * TUNNEL.length;
    const angle = i * GOLDEN_ANGLE + (rng() - 0.5) * 0.5;
    const r = radius * (1 + (rng() - 0.5) * 0.28);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // Face the axis, sticky edge toward the viewer so loose ends trail down the tube.
    const facing = quatFromBasis([sin, -cos, 0], [0, 0, 1], [-cos, -sin, 0]);
    const skew = quatFromEuler((rng() - 0.5) * 0.3, (rng() - 0.5) * 0.3, (rng() - 0.5) * 0.7);
    writeSlot(
      formation,
      i,
      [cos * r, sin * r, z],
      quatMultiply(facing, skew),
      radius * (0.17 + rng() * 0.07),
      fract(angle / TAU + z * 0.012),
    );
  }
  return formation;
}

/** Everything that fell off the wall, heaped along the bottom of the frame. */
export function pileFormation(count: number, view: Viewport, rng: Rng): Formation {
  const formation = createFormation(count);
  const noiseSeed = Math.floor(rng() * 1000);
  for (let i = 0; i < count; i++) {
    const z = -1.5 + rng() * 3.5;
    const depthScale = (CAMERA.distance - z) / CAMERA.distance;
    const x = (rng() - 0.5) * view.width * 1.15 * depthScale;
    const heap = view.height * (0.09 + 0.1 * fbm(x * 0.45, 0, noiseSeed));
    const y = (-view.height / 2) * depthScale - 0.08 + heap * Math.pow(rng(), 1.7);
    writeSlot(
      formation,
      i,
      [x, y, z],
      quatFromEuler(-0.15 - rng() * 1.1, (rng() - 0.5) * 0.9, rng() * TAU),
      0.42 + rng() * 0.3,
      rng(),
    );
  }
  return formation;
}
