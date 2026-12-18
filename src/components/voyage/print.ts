import { pulp } from "@/components/art/stock";
import { drawHouses } from "@/components/city/art/houses";
import { drawShops } from "@/components/city/art/shops";
import { drawWindows } from "@/components/city/art/windows";
import { gradient, polygon } from "@/components/letter/art/tools";
import { foldPaper } from "@/components/ocean/art/boat";
import { STORIES } from "@/domain/city";
import { smoothstep } from "@/domain/math/scalar";
import { noteColor } from "@/domain/palette";
import { createRng, fbm } from "@/domain/random";

type Brush = CanvasRenderingContext2D;
const yellow = noteColor("yellow").hex;
const horizon = 473;
const circle = Math.PI * 2;

// Only the original fictional windows are printed on the scenery.
export function printStreet(paper: boolean) {
  const strip = document.createElement("canvas");
  strip.width = 1800;
  strip.height = 550;
  const c = strip.getContext("2d");
  if (!c) return null;
  c.translate(0, -300);
  drawHouses(c, paper);
  drawWindows(c, new Map(STORIES.map(story => [story.slot, story])), paper);
  drawShops(c, paper);
  return strip;
}

function sky(c: Brush, w: number, t: number, paper: boolean) {
  const random = createRng(87);
  const rise = smoothstep(.16, .79, t);
  const r = Math.min(w * .285, 231);
  const x = w * .5, y = horizon + r * (.82 - rise * 1.08);
  const light = paper ? "#fffdf1" : "#ffda88";
  c.fillStyle = paper ? gradient(c, 0, horizon, "#0b0b0b", "#212020", "#7d7a74") :
    gradient(c, 0, horizon, "#0a1136", "#423271", "#b15e80", "#fd9962");
  c.fillRect(0, 0, w, horizon + 1);
  for (let i = 0; i < 245; i++) {
    const sx = random() * w, sy = random() * 415;
    const s = 1.1 + random() ** 10 * 3.8;
    c.globalAlpha = .52 + .4 * Math.sin(i + t * 7);
    c.fillStyle = light;
    c.fillRect(sx, sy, s, s);
    if (s > 4) polygon(c, light, sx, sy - 13, sx + 3, sy - 3, sx + 10, sy, sx + 3, sy + 3,
      sx, sy + 13, sx - 3, sy + 3, sx - 10, sy, sx - 3, sy - 3);
  }
  c.globalAlpha = 1;
  c.save();
  c.translate(x, y);
  const glow = c.createRadialGradient(0, 0, r * .8, 0, 0, r * 2.6);
  glow.addColorStop(0, light + "af");
  glow.addColorStop(.24, light + "48");
  glow.addColorStop(1, light + "00");
  c.fillStyle = glow;
  c.fillRect(-r * 3, -r * 3, r * 6, r * 6);
  c.beginPath();
  for (let i = 0; i < 180; i++) {
    c.rotate(circle / 180);
    c.moveTo(r + 8, 0);
    c.lineTo(r + 19 + (i % 5 === 0 ? 50 : random() * 24), 0);
  }
  c.strokeStyle = light + "94";
  c.lineWidth = 1.65;
  c.stroke();
  c.beginPath();
  c.arc(0, 0, r, 0, circle);
  c.fillStyle = gradient(c, -r, r, "#fffefa", light, paper ? "#c4bfb9" : "#ff9955");
  c.fill();
  c.restore();

  // Thin torn strips pinned between the sun and the clock tower.
  for (const [cx, cy, width, depth] of [[.23, 249, .59, 82], [.87, 332, .54, 53], [.38, 425, .63, 23]]) {
    c.beginPath();
    for (let i = 0; i <= 230; i++) {
      const u = i / 230;
      const edge = Math.sin(Math.PI * u) * (fbm(i / 37, cy, 5, 5) * depth + random() * 5);
      c.lineTo((cx + width * (u - .5) + .05 * t) * w, cy - edge);
    }
    c.fillStyle = gradient(c, cy - depth, cy, paper ? "#c4c0b9a1" : "#fa8c82ac", paper ? "#34333469" : "#5934579e");
    c.fill();
    c.strokeStyle = light + "ab";
    c.lineWidth = 1.7;
    c.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const size = .55 + i * .15;
    c.save();
    c.translate(w * (.25 + i * .087 + t * .16), 166 - i * 19 + Math.sin(i * 5 + t * 3) * 29);
    c.scale(size, size);
    c.rotate(-.16);
    c.fillStyle = light;
    const wing = 13 + Math.sin(i * 8 + t * 25) * 9;
    c.beginPath();
    c.moveTo(-26, -wing);
    c.quadraticCurveTo(-9, -wing - 4, 0, 0);
    c.quadraticCurveTo(10, -wing - 9, 29, -wing + 2);
    c.quadraticCurveTo(10, -wing + 1, 0, 7);
    c.quadraticCurveTo(-11, -wing + 2, -26, -wing);
    c.fill();
    c.restore();
  }
}

// Pivot each printed facade about its own quay. The far buildings stay
// visible as a little silhouette on the left edge of the finished stamp.
function canal(c: Brush, street: HTMLCanvasElement, w: number, t: number) {
  const scale = Math.min(1, w / 870);
  for (const side of [-1, 1]) {
    const offset = side < 0 ? .21 * smoothstep(.44, .9, t) : 0;
    let edge = w * (.5 + side * .055 - offset);
    for (let i = 0; i < 6; i++) {
      const depth = .68 ** (5 - i);
      const turn = smoothstep(.27 + i * .049, .5 + i * .052, t);
      const rest = side < 0 && i < 5 ? .438 : 0;
      const height = Math.cos(turn * Math.PI * .5) * (1 - rest) + rest;
      const width = w * [.026, .038, .053, .077, .11, .15][i];
      const x = edge + (side < 0 ? -width : 0);
      edge += side * width;
      if (height < .001) continue;
      const base = horizon + depth * 80 * scale * (1 - turn);
      const h = (58 + depth * 480) * scale * height;
      const house = side < 0 ? [0, 2, 4, 5, 6, 8][i] : [1, 0, 3, 7, 2, 4][i];
      c.save();
      c.globalAlpha = (.42 + .58 * depth) * (1 - turn * .35);
      c.translate(x, base);
      c.transform(1, side * depth * 28 * scale / width, -side * .14 * Math.sin(turn * Math.PI), 1, 0, 0);
      c.drawImage(street, house * 200, 0, 200, 550, 0, -h, width + 1, h);
      c.scale(1, -.39);
      c.globalAlpha *= .48;
      c.drawImage(street, house * 200, 0, 200, 550, 0, -h, width + 1, h);
      c.restore();
    }
  }
}

function water(c: Brush, w: number, t: number, paper: boolean) {
  c.fillStyle = paper ? gradient(c, horizon, 1000, "#888783", "#343333", "#181818", "#0b0b0c") :
    gradient(c, horizon, 1000, "#db847e", "#685282", "#23376a", "#0d1537");
  c.fillRect(0, horizon, w, 1000 - horizon);
  const random = createRng(108);
  const light = paper ? "#fffdfa" : "#ffda91";
  // A broken reflection, widening towards the bottom of the print.
  const shine = smoothstep(.11, .65, t);
  for (let i = 0; i < 1000; i++) {
    const d = random() ** 2, offset = (random() - .5) * (110 + d * 237);
    const x = w * .5 + offset + Math.sin(i + t * 13) * 12;
    const y = horizon + d * 520;
    c.fillStyle = i % 4 === 1 ? "#191526" : light;
    c.globalAlpha = (.25 + random() * .75) * (.2 + shine * .8);
    c.fillRect(x, y, (random() - .5) * 108, 1 + d * 4);
  }
  c.globalAlpha = 1;
}

// Draw the sea as overlapping sheets. Their exposed rims face the sun.
function swells(c: Brush, w: number, t: number, paper: boolean, near: boolean) {
  const random = createRng(near ? 206 : 217);
  const tide = t * 11;
  for (let i = near ? 9 : 0; i < (near ? 14 : 9); i++) {
    const y = horizon + 12 + i * i * 3.36;
    const height = 6 + i * 3.8;
    const shift = (i % 2 ? 1 : -1) * tide * (5 + i * 2);
    const top = new Path2D();
    for (let j = 0; j <= 270; j++) {
      const x = w * j / 270;
      const wave = .41 * Math.sin((x + shift) / 120 + i * 7) +
        fbm((x + shift) / 67, i, 28, 4) + random() * .086;
      top.lineTo(x, y + height * (wave - .48));
    }
    const sheet = new Path2D(top);
    sheet.lineTo(w, y + height * 2.1);
    sheet.lineTo(0, y + height * 2.1);
    const surface = gradient(c, y - height, y + height, ...(paper
      ? ["#b5b3b0", "#393939", "#0b0b0c"] : ["#e69b9c", "#343d77", "#0f1639"]));
    c.globalAlpha = near ? .92 : .24 + i * .023;
    c.fillStyle = surface;
    c.fill(sheet);
    c.globalAlpha = .85;
    c.lineWidth = .75 + .13 * i;
    const foam = c.createLinearGradient(0, 0, w, 0);
    foam.addColorStop(0, "#ffffff2b");
    foam.addColorStop(.5, paper ? "#fffffa" : "#ffdd87");
    foam.addColorStop(1, "#ffffff64");
    c.strokeStyle = foam;
    c.stroke(top);
    c.globalAlpha = 1;
    // The light skips across the facets just behind each torn rim.
    c.save();
    c.clip(sheet);
    for (let k = 0; k < 77; k++) {
      const offset = (random() - .5) * w;
      const x = .5 * w + offset + Math.sin(tide * 2 + k) * 12;
      const sy = y + height * (random() * 1.65 - .4);
      const glint = Math.max(0, 1 - Math.abs(offset) / (75 + i * 11));
      c.globalAlpha = .06 + .57 * glint;
      const length = (8 + 4 * i) * random() + 1;
      polygon(c, paper ? "#fffffa" : "#ffd98e", x - length, sy + 2, x, sy - 1, x + length, sy,
        x + length * .5, sy + (.8 + i * .35));
    }
    c.restore();
  }
}

function boat(c: Brush, w: number, t: number, paper: boolean) {
  const fold = smoothstep(0, .246, t);
  const travel = smoothstep(.13, .91, t);
  const width = Math.min(534, w * .65) * (.79 + fold * .34 - travel * .14);
  const x = w * (.412 + travel * .088);
  const y = 759 - travel * 37 + 8 * Math.sin(t * 19);
  c.save();
  c.translate(x, y);
  c.scale(width / 360, width / 360);
  c.fillStyle = "#090714be";
  c.beginPath();
  c.ellipse(0, 0, 137, 12, 0, 0, circle);
  c.fill();
  for (let i = 0; i < 6; i++) {
    const p = (t * 2.4 + i / 6) % 1;
    c.beginPath();
    c.ellipse(-p * 34, p * 21, 100 + p * 163, 8 + p * 23, 0, i % 2 ? .18 : 1.94, i % 2 ? 1.32 : 3.4);
    c.strokeStyle = paper ? "#fffeec" : "#ffcb79";
    c.globalAlpha = .87 * (1 - p);
    c.lineWidth = 1.8;
    c.stroke();
  }
  c.globalAlpha = 1;
  c.rotate(-.014 + .048 * Math.sin(t * 16));
  foldPaper(c, fold, paper);
  // A patch tucked over the moving lip, with its own folded corner.
  c.translate(115 + fold * 21, -115 + fold * 30);
  c.rotate(-.27 * fold);
  polygon(c, "#16121e77", 3, 3, 36, 3, 36, 28, 27, 38, 3, 38);
  polygon(c, yellow, 0, 0, 35, 0, 35, 25, 25, 35, 0, 35);
  polygon(c, "#fffca6", 25, 35, 25, 25, 35, 25);
  c.restore();
}

/** The stamp uses exactly the final frame of the crossing. */
export function paintCrossing(c: Brush, ratio: number, t: number, paper: boolean, street: HTMLCanvasElement | null) {
  const w = 1000 * ratio;
  c.save();
  c.scale(c.canvas.width / w, c.canvas.height / 1000);
  sky(c, w, t, paper);
  water(c, w, t, paper);
  if (street) canal(c, street, w, t);
  swells(c, w, t, paper, false);
  boat(c, w, t, paper);
  swells(c, w, t, paper, true);
  c.restore();
  c.save();
  c.globalAlpha = paper ? .54 : .31;
  c.fillStyle = pulp(c);
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.restore();
}
