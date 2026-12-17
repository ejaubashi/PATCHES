import { clamp, smoothstep } from "./math/scalar.ts";

export type Phase = "shore" | "write" | "fold" | "ready" | "sail" | "dawn";
export const FOLD_MS = 1450;
export const VOYAGE_MS = 14000;
export const NOTE_LIMIT = 280;

export const HORIZON = 0.48;
export const EYE = 5.2;

/** One continuous shot. Distances are in widths of the paper making up the sea. */
export function journey(progress: number) {
  const p = clamp(progress, 0, 1);
  const sail = smoothstep(0, .66, p);
  const calm = smoothstep(.44, .56, p);
  const storm = smoothstep(.13, .43, p) * (1 - calm);
  const sunrise = smoothstep(.55, .91, p);
  return {
    storm, sunrise,
    // At first the camera follows the boat, then it lets the boat draw away.
    travel: sail * 27,
    depth: 23 + 4 * sail + 9 * calm + 3 * smoothstep(.58, .77, p),
    swell: (1 - .86 * calm) + storm * 2.8 + sunrise * .42,
    unfold: smoothstep(.58, .7, p),
    scatter: smoothstep(.68, .93, p),
    foam: smoothstep(0, .07, p) * (1 - calm),
  };
}
export type Journey = ReturnType<typeof journey>;

/** Centreline and hull share the same moving wave train. */
export function swell(x: number, z: number, t: number) {
  return Math.sin(.24 * x + .59 * z + 1.06 * t) * .32 +
    Math.sin(.76 * x - .33 * z - 1.26 * t) * .15 +
    Math.cos(.55 * x + 1.17 * z + 1.73 * t) * .115;
}

export function projectBoat(w: number, h: number, time: number, shot: Journey) {
  const { travel, depth, swell: scale, storm } = shot;
  const z = depth + travel;
  const x = .38 * Math.sin(time * .62) + storm * Math.sin(time * 2.1) * 1.2;
  const tip = swell(x + .9, z, time), tail = swell(x - .9, z, time);
  return {
    x: w / 2 + h * x / depth,
    y: h * (HORIZON + (EYE - scale * swell(x, z, time)) / depth),
    angle: Math.atan2((tail - tip) * scale, 4.8),
    width: Math.min(h * .361, w * .62) * 23 / depth,
  };
}
