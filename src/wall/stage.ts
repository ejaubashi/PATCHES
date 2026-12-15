import type { Blast } from "@/domain/physics/PaperSim";
import type { SignalId } from "@/domain/screen/signals";

export interface Ripple {
  /** Normalised device coordinates, -1 to 1. */
  x: number;
  y: number;
  /** `stageTime()` at which it was emitted. */
  time: number;
}

export const RIPPLE_COUNT = 4;

/**
 * Per-frame values shared between the DOM and the WebGL wall. Written by
 * scroll and pointer handlers, read inside the render loop. Deliberately not
 * React state: nothing here should trigger a render.
 */
export const stage = {
  /** Scene index with fraction, see `sceneFloat`. */
  progress: 0,
  /** Local 0-1 progress of each scene. */
  scenes: [0, 0, 0, 0],
  /** `jumped` marks a position that did not come from a continuous move (a new touch). */
  pointer: { x: 0, y: 0, lastMove: -1e9, present: false, jumped: false },
  ripples: Array.from({ length: RIPPLE_COUNT }, (): Ripple => ({ x: 0, y: 0, time: -1e9 })),
  rippleCursor: 0,
  /** Shoves waiting to be applied to the paper simulation; drained every frame. */
  blasts: [] as Blast[],
  signal: "wave" as SignalId,
  reducedMotion: false,
};

const origin = typeof performance === "undefined" ? 0 : performance.now();

/** Seconds since the page loaded; the clock every wall animation runs on. */
export function stageTime(): number {
  return (performance.now() - origin) / 1000;
}

export function emitRipple(x: number, y: number): void {
  const ripple = stage.ripples[stage.rippleCursor];
  ripple.x = x;
  ripple.y = y;
  ripple.time = stageTime();
  stage.rippleCursor = (stage.rippleCursor + 1) % RIPPLE_COUNT;
}

/** Knocks notes off the wall around a point on screen. */
export function emitBlast(x: number, y: number, strength = 1): void {
  if (stage.blasts.length < 8) stage.blasts.push({ x, y, strength });
}

/** Client pixels to normalised device coordinates. */
export function toNdc(clientX: number, clientY: number): { x: number; y: number } {
  return { x: (clientX / window.innerWidth) * 2 - 1, y: 1 - (clientY / window.innerHeight) * 2 };
}
