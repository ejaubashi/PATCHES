import { gradient } from "@/components/letter/art/tools";

type Ink = string | CanvasGradient;
export type Press = ReturnType<typeof press>;

export const turn = Math.PI * 2;

export function press(c: CanvasRenderingContext2D, paper: boolean) {
  function tone(mono: string, color: string) {
    return paper ? mono : color;
  }
  function wash(top: number, bottom: number, ...colors: string[]) {
    return gradient(c, top, bottom, ...colors);
  }
  function cut(path: string | Path2D, color: Ink) {
    c.fillStyle = color;
    c.fill(typeof path === "string" ? new Path2D(path) : path);
  }
  function rule(path: string | Path2D, color: Ink, weight = 1) {
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.stroke(typeof path === "string" ? new Path2D(path) : path);
  }
  function strip(x: number, y: number, w: number, h: number, color: Ink) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function disc(x: number, y: number, r: number, color: Ink) {
    c.beginPath();
    c.arc(x, y, r, 0, turn);
    c.fillStyle = color;
    c.fill();
  }
  function glow(x: number, y: number, r: number, color: string) {
    const light = c.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + "00");
    strip(x - r, y - r, r * 2, r * 2, light);
  }

  return { c, tone, wash, cut, rule, strip, disc, glow,
    night: tone("#101011", "#130f2a"), ink: tone("#272525", "#361e45"),
    half: tone("#656260", "#8d4760"), edge: tone("#c8c2bb", "#ef976b"),
    light: tone("#fffcf2", "#ffe29b") };
}
