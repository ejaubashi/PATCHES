import type { Quat, Vec3 } from "../math/quat.ts";

/** World units visible on the wall plane (z = 0) through the resting camera. */
export interface Viewport {
  width: number;
  height: number;
}

/** One arrangement of every note. Arrays are indexed by slot until baked, then by instance. */
export interface Formation {
  count: number;
  /** xyz */
  position: Float32Array;
  /** quaternion xyzw */
  rotation: Float32Array;
  scale: Float32Array;
  /** Brightness multiplier, used to push background notes back. */
  gain: Float32Array;
  /** Scalar the colour bands are cut from. */
  field: Float32Array;
}

export const CAMERA = { fov: 35, distance: 12 } as const;

export function viewportAt(aspect: number): Viewport {
  const height = 2 * CAMERA.distance * Math.tan((CAMERA.fov * Math.PI) / 360);
  return { width: height * aspect, height };
}

export function createFormation(count: number): Formation {
  return {
    count,
    position: new Float32Array(count * 3),
    rotation: new Float32Array(count * 4),
    scale: new Float32Array(count),
    gain: new Float32Array(count).fill(1),
    field: new Float32Array(count),
  };
}

export function writeSlot(
  formation: Formation,
  index: number,
  position: Vec3,
  rotation: Quat,
  scale: number,
  field: number,
  gain = 1,
): void {
  formation.position.set(position, index * 3);
  formation.rotation.set(rotation, index * 4);
  formation.scale[index] = scale;
  formation.field[index] = field;
  formation.gain[index] = gain;
}
