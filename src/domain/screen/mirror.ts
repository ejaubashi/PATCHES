/** Below this spread the picture is treated as flat, so sensor noise is not stretched into static. */
const MIN_RANGE = 0.15;

/**
 * Turns a small RGBA camera frame into screen brightness: luminance, flipped
 * left to right so it reads as a mirror, then stretched to use the full range
 * so a dim room still gives a readable picture.
 */
export function mirrorFrame(rgba: ArrayLike<number>, cols: number, rows: number, out: Float32Array): void {
  let darkest = 1;
  let brightest = 0;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const source = (row * cols + (cols - 1 - col)) * 4;
      const luma = (0.2126 * rgba[source] + 0.7152 * rgba[source + 1] + 0.0722 * rgba[source + 2]) / 255;
      out[row * cols + col] = luma;
      // Normalize against the same Float32 samples we read back, including flat frames.
      const sample = out[row * cols + col];
      if (sample < darkest) darkest = sample;
      if (sample > brightest) brightest = sample;
    }
  }
  const range = Math.max(brightest - darkest, MIN_RANGE);
  for (let i = 0; i < cols * rows; i++) {
    const level = Math.min(1, (out[i] - darkest) / range);
    // An S-curve pushes midtones apart; the wall has few levels to spare.
    out[i] = level * level * (3 - 2 * level);
  }
}
