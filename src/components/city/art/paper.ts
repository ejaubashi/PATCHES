import { pulp } from "@/components/art/stock";

const inks = new Map<string, string>();

/** Keep the opacity of the original painted details, using a short scale of printing inks. */
export function ink(hex: string) {
  const cached = inks.get(hex);
  if (cached) return cached;
  const color = parseInt(hex.slice(1, 7), 16);
  const light = (color >> 16) * .44 + ((color >> 8) & 255) * .44 + (color & 255) * .12;
  const tone = ["0b", "21", "40", "65", "84", "aa", "c6", "e5", "fa"][Math.floor(light / 29)];
  const print = "#" + tone.repeat(3) + hex.slice(7);
  inks.set(hex, print);
  return print;
}

/** Print the grain into each static layer at device resolution, preserving cut edges. */
export function pressPaper(c: CanvasRenderingContext2D) {
  c.save();
  c.resetTransform();
  c.globalCompositeOperation = "source-atop";
  c.globalAlpha = .6;
  c.fillStyle = pulp(c);
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.restore();
}
