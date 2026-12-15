import type { AlphaMask } from "@/domain/formations";

const MAX_HEIGHT = 2048;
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
    const fit = 1 / width;
    return {
      line,
      size: BASE_SIZE * fit,
      left: metrics.actualBoundingBoxLeft * fit,
      ascent: metrics.actualBoundingBoxAscent * fit,
      height: (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent) * fit,
    };
  });

  // The coverage table costs eight bytes per pixel on top of the canvas.
  // Stacked words need fewer horizontal samples and can otherwise get very tall.
  const ratio = rows.reduce((sum, row) => sum + row.height, 0) + LINE_GAP * (rows.length - 1);
  const width = Math.min(rows.length > 1 ? 512 : 1024, Math.floor(MAX_HEIGHT / ratio));
  const height = Math.ceil(ratio * width);
  canvas.width = width;
  canvas.height = height;
  context.fillStyle = "#fff";
  context.textBaseline = "alphabetic";
  let top = 0;
  for (const row of rows) {
    setFont(row.size * width);
    context.fillText(row.line, row.left * width, (top + row.ascent) * width);
    top += row.height + LINE_GAP;
  }

  const rgba = context.getImageData(0, 0, width, height).data;
  canvas.width = 0;
  const data = new Uint8Array(width * height);
  for (let i = 0; i < data.length; i++) data[i] = rgba[i * 4 + 3];
  return { width, height, data };
}
