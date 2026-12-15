import { shuffleRange, type Rng } from "../random.ts";
import { allocateCounts } from "../palette.ts";
import type { Formation } from "./types.ts";

export interface ColorBlock {
  start: number;
  end: number;
}

/** Instances are grouped by colour, so a colour is a contiguous index range. */
export interface InstanceLayout {
  count: number;
  colorIndex: Uint8Array;
  blocks: ColorBlock[];
}

export function createInstanceLayout(count: number, shares: readonly number[]): InstanceLayout {
  const colorIndex = new Uint8Array(count);
  const blocks: ColorBlock[] = [];
  let cursor = 0;
  allocateCounts(count, shares).forEach((size, color) => {
    colorIndex.fill(color, cursor, cursor + size);
    blocks.push({ start: cursor, end: cursor + size });
    cursor += size;
  });
  return { count, colorIndex, blocks };
}

/**
 * Gives every instance a slot. Slots are ranked by the formation's field and cut
 * into quantile bands sized to each colour, so colours land in coherent patches
 * while a physical note keeps its colour from one formation to the next.
 */
export function assignSlots(field: Float32Array, layout: InstanceLayout, rng: Rng): Uint32Array {
  const slots = Uint32Array.from({ length: field.length }, (_, index) => index);
  slots.sort((a, b) => field[a] - field[b]);
  for (const block of layout.blocks) shuffleRange(slots, block.start, block.end, rng);
  return slots;
}

export function permute(source: Float32Array, slotOf: Uint32Array, itemSize: number): Float32Array {
  const out = new Float32Array(source.length);
  for (let i = 0; i < slotOf.length; i++) {
    const from = slotOf[i] * itemSize;
    for (let k = 0; k < itemSize; k++) out[i * itemSize + k] = source[from + k];
  }
  return out;
}

/** Reorders a slot-indexed formation into instance order. */
export function bakeFormation(formation: Formation, slotOf: Uint32Array): Formation {
  return {
    count: formation.count,
    position: permute(formation.position, slotOf, 3),
    rotation: permute(formation.rotation, slotOf, 4),
    scale: permute(formation.scale, slotOf, 1),
    gain: permute(formation.gain, slotOf, 1),
    field: permute(formation.field, slotOf, 1),
  };
}
