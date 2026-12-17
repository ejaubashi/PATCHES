import { clamp, smoothstep } from "@/domain/math/scalar";
import { projectBoat, type Journey } from "@/domain/ocean";
import { createRng } from "@/domain/random";
import { gradient, polygon } from "@/components/letter/art/tools";

type Ctx = CanvasRenderingContext2D;
type Boat = ReturnType<typeof projectBoat>;

function stroke(c: Ctx, color: string, width: number, ...points: number[]) {
  c.beginPath();
  c.strokeStyle = color;
  c.lineWidth = width;
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i+1]);
  c.stroke();
}

/** Paper in local boat coordinates. The two sides turn on the diagonals,
 * then the centre rises and the lower flap opens into the hull. */
function foldPaper(c: Ctx, fold: number) {
  const shape = smoothstep(.34, 1, fold);
  const brim = smoothstep(.5, .95, fold);
  const top = -279 + 129 * shape;
  const left = -150 - 30 * brim, right = 150 + 30 * brim;
  const seam = 9 * shape;
  const back = -129 + 42 * shape;
  const bow = back - 12 * shape;
  const foot = 150 - 53 * shape;
  const join = -129 + 79 * shape;
  const ridge = seam - 23 * shape;

  // Interior of the hull and the two shadowed pockets.
  polygon(c, gradient(c, back, join + 1, "#ffe8a6", "#bc6932", "#864322"),
    left, back, seam, back - 24 * shape, right, bow, foot, 0, -foot, 0);
  polygon(c, "#78342491", left, back, -36, back - 15 * shape, 0, join, -foot, 0);
  polygon(c, "#733219b0", right, bow, 60, back - 20 * shape, 25, join, foot, 0);

  // The valley between two ridges catches the warm light.
  const lx = -150 + 28 * shape, rx = 150 - 40 * shape;
  const base = -129 + 106 * shape;
  polygon(c, gradient(c, top, base, "#fffae0", "#fff3b7", "#e7a955"), lx, base, ridge, top, seam, base);
  polygon(c, gradient(c, top, base, "#fff0a7", "#ffcb64", "#b65b29"), ridge, top, rx, base, seam, base);
  polygon(c, "#ffffdf99", ridge, top, seam - 1, base, seam + 2, base);
  stroke(c, "#fffbd8", 1.65, lx, base, ridge, top, rx, base);

  // Perspective projection of the two triangular corners rotating around
  // their diagonal hinges. At rest the tips coincide behind the centre ridge.
  for (const sign of [-1, 1]) {
    const turn = smoothstep(sign === -1 ? 0 : .12, sign === -1 ? .4 : .53, fold);
    if (turn >= 1) continue;
    const angle = turn * Math.PI;
    const scale = 640 / (640 - 106 * Math.sin(angle));
    const x = sign * 75 * (1 + Math.cos(angle)) * scale;
    const y = top + 75 - 75 * Math.cos(angle) * scale;
    const edge = sign < 0 ? lx : rx;
    polygon(c, gradient(c, top, base, "#fff9c9", turn < .5 ? "#ffe8a4" : "#c77e3e"),
      edge, base, ridge, top, x, y);
    stroke(c, "#ffffdbbb", 1.8, edge, base, x, y, ridge, top);
  }

  // Outer faces. The high tips and low centre draw a single V-shaped rim.
  const edge = -foot - 3 * shape;
  const low = -8 * shape;
  polygon(c, gradient(c, back, 0, "#fffbd0", "#ffde7f", "#ffb84e"),
    left, back, 8 * shape, join, foot, 0, edge, low);
  polygon(c, gradient(c, bow, 0, "#fff198", "#ffca62", "#e78a3b"),
    right, bow, 8 * shape, join, edge, low, foot, 0);
  polygon(c, "#d9772d4d", right, bow, foot, 0, 76 * shape, -shape * 2);
  polygon(c, "#fffce36b", left, back, 8 * shape, join, left + 10, back + 6);
  stroke(c, "#fffadc", 2.4, left, back, 8 * shape, join, right, bow);
  stroke(c, "#fff1bd", 1, left, back, edge, low, foot, 0, right, bow);
  stroke(c, "#d37837aa", 1.1, edge, low, 8 * shape, join);
  stroke(c, "#fff9c9bb", 1.1, edge + 2, low, 8 * shape, join + 1);
  if (shape > .55) {
    c.save();
    c.globalAlpha *= smoothstep(.55, 1, shape);
    // A small stamped compass rose.
    c.translate(-71, -41);
    c.rotate(.15);
    c.beginPath();
    c.arc(0, 0, 10.4, 0, Math.PI * 2);
    c.lineWidth = 1.3;
    c.strokeStyle = "#83452d99";
    c.stroke();
    polygon(c, "#723d30c9", 0,-14,2,-2,9,0,2,2,0,14,-2,2,-9,0,-2,-2);
    c.restore();
  }
}

function reflection(c: Ctx, boat: Boat, t: number, wake: number) {
  const rand = createRng(461);
  c.save();
  c.translate(boat.x, boat.y);
  c.scale(boat.width / 360, boat.width / 360);
  c.fillStyle = "#05031399";
  c.beginPath();
  c.ellipse(0, 2, 139, 14, boat.angle * .65, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 114; i++) {
    const depth = rand();
    const x = (rand() - .5) * (195 - depth * 65);
    const y = depth * depth * 116;
    c.globalAlpha = .72 * (1 - depth);
    c.fillStyle = i % 4 === 1 ? "#ffe198" : "#f49a49";
    c.fillRect(x + Math.sin(t * 2 + i) * 8, y + 6, 8 + rand() * 32, rand() * 3);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6 + .17 * t) % 1;
    c.globalAlpha = .75 * (1 - a);
    c.beginPath();
    c.ellipse(0, 4 + a * 160 * wake, 114 + a * (165 + 160 * wake), 9 + a * 32, 0, i % 2 ? .14 : 2.48, i % 2 ? 1.2 : 3.8);
    c.lineWidth = 1.3 + wake;
    c.strokeStyle = i % 3 ? "#fff0b0" : "#ffeacc";
    c.stroke();
  }
  c.restore();
}

function fragments(c: Ctx, boat: Boat, w: number, h: number, spread: number) {
  const rand = createRng(243);
  const width = boat.width * .76;
  for (let row = 0; row < 14; row++) {
    for (let col = 0; col < 15; col++) {
      const speed = .84 + rand() * .94;
      const wind = (rand() - .5) * Math.min(w * 1.08, h * 1.36);
      const lift = rand() * .42 + .17;
      const turn = rand() * 8 + 4;
      const p = clamp((spread - .14 * rand()) * speed * 1.24, 0, 1);
      const x = boat.x + (col - 7) * width / 15 + Math.sin(p * Math.PI * .72) * wind;
      const y = boat.y - (13.5 - row) * width / 15 - p * lift * h;
      const size = width / 15 * (1 - p * p);
      c.save();
      c.translate(x, y);
      c.rotate(turn * p);
      c.globalAlpha = 1 - p;
      c.fillStyle = rand() > .38 ? "#ffefad" : "#fffcdb";
      c.scale(1, Math.cos(p * turn * 2));
      c.fillRect(-size * .5, -size * .5, size * 1.02, size * 1.02);
      c.restore();
    }
  }
}

export function paintBoat(c: Ctx, w: number, h: number, t: number, shot: Journey, fold: number) {
  if (shot.scatter >= 1) return;
  const boat = projectBoat(w, h, t, shot);
  const folded = fold * (1 - shot.unfold);
  const enlarging = 1 - smoothstep(.05, .8, fold);
  boat.width *= 1 + .35 * enlarging - shot.unfold * .09;
  boat.y += enlarging * h * .02;

  if (folded > .15) reflection(c, boat, t, shot.foam);
  if (shot.scatter > 0) return fragments(c, boat, w, h, shot.scatter);

  c.save();
  c.translate(boat.x, boat.y);
  c.rotate(boat.angle + .045 * Math.sin(fold * Math.PI * 2));
  c.scale(boat.width / 360, boat.width / 360);
  const halo = c.createRadialGradient(0, -64, 34, 0, -60, 211);
  halo.addColorStop(0, "#ffaf487a");
  halo.addColorStop(1, "#ffbe3300");
  c.fillStyle = halo;
  c.fillRect(-226, -273, 452, 454);
  foldPaper(c, folded);
  c.restore();
}
