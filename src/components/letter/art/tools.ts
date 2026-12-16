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
