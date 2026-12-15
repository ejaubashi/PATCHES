import { clamp } from "./math/scalar.ts";

/** A scene's block in the document, in pixels. */
export interface SceneSpan {
  top: number;
  height: number;
}

const HOLD = 0.12;

/**
 * Scroll position as a scene index with a fractional part: `1.5` is halfway
 * between scene 1 and scene 2. A change happens while the seam between two
 * scenes crosses the viewport, and holds still while a scene fills it.
 */
export function sceneFloat(scrollY: number, viewport: number, spans: readonly SceneSpan[]): number {
  let value = 0;
  for (let i = 1; i < spans.length; i++) {
    const crossed = (scrollY + viewport - spans[i].top) / viewport;
    value += clamp((crossed - HOLD) / (1 - HOLD * 2), 0, 1);
  }
  return value;
}

/** 0 when a scene's top edge enters the viewport, 1 when its bottom edge leaves. */
export function sceneProgress(scrollY: number, viewport: number, span: SceneSpan): number {
  return clamp((scrollY + viewport - span.top) / (span.height + viewport), 0, 1);
}

/** How many of `steps` evenly spaced beats have been reached between `start` and `end`. */
export function stepAt(progress: number, steps: number, start: number, end: number): number {
  if (progress < start) return 0;
  return Math.min(steps, 1 + Math.floor(((progress - start) / (end - start)) * steps));
}
