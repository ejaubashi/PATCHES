import { quatFromAxisAngle, quatFromEuler } from "../math/quat.ts";
import { valueNoise, type Rng } from "../random.ts";
import { CAMERA, createFormation, writeSlot, type Formation, type Viewport } from "./types.ts";

/** Coverage bitmap (0-255), row-major from the top-left. */
export interface AlphaMask {
  width: number;
  height: number;
  data: Uint8Array;
}

export interface MaskCells {
  /** Cell edge in mask pixels. */
  cellSize: number;
  count: number;
  /** Cell centres in mask pixels (x, y). */
  centers: Float32Array;
}

/**
 * Lays the finest square grid over the mask that still fits in `maxCells`
 * covered cells, so the wordmark uses as many notes as it is allowed to.
 */
export function sampleMask(mask: AlphaMask, maxCells: number, threshold = 0.5): MaskCells {
  const { width, height, data } = mask;
  const stride = width + 1;
  const sat = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += data[y * width + x];
      sat[(y + 1) * stride + x + 1] = sat[y * stride + x + 1] + row;
    }
  }
  const edge = (value: number, max: number) => Math.min(max, Math.max(0, Math.round(value)));
  const area = (x0: number, y0: number, x1: number, y1: number) =>
    sat[y1 * stride + x1] - sat[y0 * stride + x1] - sat[y1 * stride + x0] + sat[y0 * stride + x0];

  let best: MaskCells = { cellSize: height, count: 0, centers: new Float32Array(0) };
  for (let rows = 3; rows <= 96; rows++) {
    const cellSize = height / rows;
    const cols = Math.ceil(width / cellSize);
    const offset = (width - cols * cellSize) / 2;
    const centers: number[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const left = offset + c * cellSize;
        const top = r * cellSize;
        const covered = area(
          edge(left, width),
          edge(top, height),
          edge(left + cellSize, width),
          edge(top + cellSize, height),
        );
        if (covered / (255 * cellSize * cellSize) >= threshold) {
          centers.push(left + cellSize / 2, top + cellSize / 2);
        }
      }
    }
    const count = centers.length / 2;
    if (count > 0 && count <= maxCells) best = { cellSize, count, centers: Float32Array.from(centers) };
  }
  return best;
}

export interface WordmarkFormation extends Formation {
  /** Notes that spell the word; the rest hang in the background. */
  textCount: number;
}

const TEXT_SHARE = 0.55;
const FOREGROUND_SHARE = 0.03;

/** The wordmark as a note mosaic, with spare notes as a dim field behind it. */
export function wordmarkFormation(
  count: number,
  view: Viewport,
  mask: AlphaMask,
  rng: Rng,
  frameHeight = Infinity,
): WordmarkFormation {
  const formation = createFormation(count);
  const cells = sampleMask(mask, Math.round(count * TEXT_SHARE));
  const maskAspect = mask.width / mask.height;
  // On a phone the read-me note sits below the letters, or beside them in landscape.
  const portrait = view.width <= view.height;
  const beside = !portrait && frameHeight <= 600;
  const maxHeight = portrait ? Math.min(0.52, 1 - 320 / frameHeight) : 0.52;
  const width = Math.min(view.width * (beside ? 0.44 : 0.88), view.height * Math.max(0.2, maxHeight) * maskAspect);
  const unit = width / mask.width;
  const noteSize = cells.cellSize * unit;
  const lift = view.height * (portrait ? 0.115 : beside ? -0.06 : 0.035);
  const shift = beside ? -view.width * 0.24 : 0;
  const noiseSeed = Math.floor(rng() * 1000);

  for (let i = 0; i < cells.count; i++) {
    const x = (cells.centers[i * 2] - mask.width / 2) * unit + shift;
    const y = (mask.height / 2 - cells.centers[i * 2 + 1]) * unit + lift;
    const band = (x - shift) / view.width + (y / view.height) * 0.45 + (valueNoise(x * 1.1, y * 1.1, noiseSeed) - 0.5) * 0.1;
    writeSlot(
      formation,
      i,
      [x + (rng() - 0.5) * noteSize * 0.1, y + (rng() - 0.5) * noteSize * 0.1, rng() * 0.05],
      quatFromAxisAngle([0, 0, 1], (rng() - 0.5) * 0.2),
      noteSize * 1.04,
      band,
    );
  }

  const spare = count - cells.count;
  // A close-up sheet can hide an entire letter at the edge of a phone.
  const foreground = portrait || beside ? 0 : Math.round(spare * FOREGROUND_SHARE);
  // Narrow frames have less room at the edges, so the close-up notes shrink with them.
  const foregroundSize = Math.min(1, Math.max(0.4, view.width / 9));
  for (let i = cells.count; i < count; i++) {
    // Borrow a band from a random letter note so colours split evenly between word and field.
    const field = cells.count > 0 ? formation.field[Math.floor(rng() * cells.count)] : rng();
    if (i - cells.count < foreground) {
      // A few large notes drifting at the edges of the frame, close to the lens.
      const z = 3 + rng() * 4.5;
      const reach = (CAMERA.distance - z) / CAMERA.distance;
      const angle = rng() * Math.PI * 2;
      const spread = 0.98 + rng() * 0.22;
      writeSlot(
        formation,
        i,
        [Math.cos(angle) * (view.width / 2) * reach * spread, Math.sin(angle) * (view.height / 2) * reach * spread, z],
        quatFromEuler((rng() - 0.5) * 1.4, (rng() - 0.5) * 1.4, rng() * Math.PI * 2),
        (0.45 + rng() * 0.35) * foregroundSize,
        field,
        0.42,
      );
    } else {
      writeSlot(
        formation,
        i,
        [(rng() - 0.5) * view.width * 2.8, (rng() - 0.5) * view.height * 2.6, -6 - rng() * 30],
        quatFromEuler((rng() - 0.5) * 1.3, (rng() - 0.5) * 1.3, rng() * Math.PI * 2),
        0.3 + rng() * 0.36,
        field,
        0.22,
      );
    }
  }
  return { ...formation, textCount: cells.count };
}
