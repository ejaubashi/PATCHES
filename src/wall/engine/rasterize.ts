import type { AlphaMask } from "@/domain/formations";

const WIDTH = 1024;
const BASE_SIZE = 320;
const TRACKING = 0.085;
const LINE_GAP = 0.05;

type TrackedContext = CanvasRenderingContext2D & { letterSpacing?: string };

/**
 * Draws the wordmark into a coverage bitmap. Every line is scaled to the same
 * width, poster style, so a stacked layout fills a portrait screen.
 */
export async function rasterizeWordmark(lines: readonly string[], fontFamily: string): Promise<AlphaMask> {
  const font = (size: number) => `400 ${size}px ${fontFamily}`;
  try {
    await document.fonts.load(font(BASE_SIZE), lines.join(""));
  } catch {
    // Fall through: the canvas will use the fallback face in the stack.
  }

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true }) as TrackedContext | null;
  if (!context) throw new Error("2D canvas is unavailable");
  const setFont = (size: number) => {
    context.font = font(size);
    if ("letterSpacing" in context) context.letterSpacing = `${size * TRACKING}px`;
  };

  setFont(BASE_SIZE);
  const rows = lines.map((line) => {
    const metrics = context.measureText(line);
    // Canvas tracking adds a trailing gap after the last glyph; leave it out of the fit.
    const width = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
    const fit = WIDTH / width;
    return {
      line,
      size: BASE_SIZE * fit,
      left: metrics.actualBoundingBoxLeft * fit,
      ascent: metrics.actualBoundingBoxAscent * fit,
      height: (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent) * fit,
    };
  });

  const gap = WIDTH * LINE_GAP;
  const height = Math.ceil(rows.reduce((sum, row) => sum + row.height, 0) + gap * (rows.length - 1));
  canvas.width = WIDTH;
  canvas.height = height;
  context.fillStyle = "#fff";
  context.textBaseline = "alphabetic";
  let top = 0;
  for (const row of rows) {
    setFont(row.size);
    context.fillText(row.line, row.left, top + row.ascent);
    top += row.height + gap;
  }

  const rgba = context.getImageData(0, 0, WIDTH, height).data;
  const data = new Uint8Array(WIDTH * height);
  for (let i = 0; i < data.length; i++) data[i] = rgba[i * 4 + 3];
  return { width: WIDTH, height, data };
}
