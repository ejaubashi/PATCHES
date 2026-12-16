import { createRng } from "@/domain/random";

export const random = createRng;

export type Layer = "far" | "middle" | "near";

export function gradient(ctx: CanvasRenderingContext2D, y0: number, y1: number, ...colors: string[]) {
  const gradient = ctx.createLinearGradient(0, y0, 0, y1);
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}

export function polygon(ctx: CanvasRenderingContext2D, color: string | CanvasGradient, ...points: number[]) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i+1]);
  ctx.closePath();
  ctx.fill();
}

export function grain() {
  const rand = random(87);
  const tile = document.createElement("canvas");
  tile.width = tile.height = 192;
  const c = tile.getContext("2d");
  if (!c) return "none";
  const pixels = c.createImageData(192, 192);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data.fill(rand() * 255, i, i + 3);
    pixels.data[i + 3] = 255;
  }
  c.putImageData(pixels, 0, 0);
  return `url(${tile.toDataURL()})`;
}
