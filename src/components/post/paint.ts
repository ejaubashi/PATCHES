import { drawCity } from "@/components/letter/art/city";
import { drawCoast } from "@/components/letter/art/coast";
import { drawForest } from "@/components/letter/art/forest";
import { drawPaperSky, printLayer } from "@/components/letter/art/print";
import { drawSky } from "@/components/letter/art/sky";
import { gradient, polygon, random } from "@/components/letter/art/tools";
import { paintCrossing, printStreet } from "@/components/voyage/print";
import { smoothstep } from "@/domain/math/scalar";
import { noteColor } from "@/domain/palette";

type Brush = CanvasRenderingContext2D;
const scenes = { city: drawCity, coast: drawCoast, forest: drawForest };
type World = keyof typeof scenes;
const circle = Math.PI * 2;
const canary = noteColor("yellow").hex;

function sheet(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");
  return ctx;
}

// Keep the expensive engraving pass outside the frame loop. The cutouts are
// private to one export so a finished film can release all four canvases.
function cutouts(world: World, paper: boolean, width: number, height: number) {
  const w = 1000 * width / height;
  return (["sky", "far", "middle", "near"] as const).map(layer => {
    const c = sheet(width, height);
    c.scale(height / 1000, height / 1000);
    if (layer === "sky") {
      if (paper) drawPaperSky(c, w, 1000);
      else drawSky(c, w, 1000, world);
    } else {
      scenes[world](c, w, 1000, layer);
      if (paper) printLayer(c, world, layer);
    }
    return c.canvas;
  });
}

function reflections(c: Brush, w: number, world: World, phase: number) {
  const rng = random(305);
  const shore = world === "coast" ? 567 : 626;
  c.fillStyle = "#fffce7";
  for (let i = 0; i < 80; i++) {
    const depth = rng() ** 2;
    const x = w * ((w < 1000 ? .16 : .18) + (rng() - .5) * (.11 + depth * .21));
    const shimmer = Math.sin(i + phase * (i % 3 + 1));
    c.globalAlpha = .7 * shimmer ** 4;
    c.fillRect(x + 6 * shimmer, shore + depth * 178, 2 + rng() * 22, 1 + depth * 2);
  }
  c.globalAlpha = 1;
}

function fireflies(c: Brush, w: number, phase: number, paper: boolean) {
  const rng = random(87);
  const light = paper ? "#fffef8" : "#ffda88";
  for (let i = 0; i < 60; i++) {
    const x = rng() * w + Math.sin(i + phase) * 15;
    const y = rng() * 1000 + Math.cos(i * 3 + phase) * 10;
    const r = 1 + rng() ** 3 * 3.2;
    c.globalAlpha = (.5 + .5 * Math.sin(i + phase * (1 + i % 2))) ** 2;
    c.fillStyle = light + "28";
    c.beginPath();
    c.arc(x, y, r * 2.4, 0, circle);
    c.fill();
    polygon(c, light, x, y - 2 * r, x + r, y, x, y + 2 * r, x - r, y);
  }
  c.globalAlpha = 1;
}

function flight(c: Brush, w: number, t: number) {
  // Follow the tangent of the same curve as the disappearing stitches.
  const x = (u: number) => w * (1.4 * u - .2);
  const y = (u: number) => 326 + 88 * Math.sin(circle * u);
  const scale = Math.min(w * .29, 240) / 160;
  const pitch = Math.atan2(88 * circle * Math.cos(circle * t), w * 1.4);
  c.save();
  c.lineCap = "round";
  c.lineWidth = 2.4 * scale;
  c.strokeStyle = "#fffde6";
  c.shadowColor = "#141022aa";
  c.shadowBlur = 3;
  for (let i = 0; i < 15; i++) {
    const u = t - (72 + 19 * i) * scale / (1.4 * w);
    const end = u - 8 * scale / (1.4 * w);
    c.globalAlpha = (1 - i / 15) * (1 - smoothstep(.83, 1, t));
    c.beginPath();
    c.moveTo(x(u), y(u));
    c.lineTo(x(end), y(end));
    c.stroke();
  }
  c.globalAlpha = 1;
  c.translate(x(t), y(t));
  c.rotate(pitch);
  c.scale(scale, scale);
  const bank = Math.sin(2 * circle * t) * 9;
  // The tip joins both wings, their shaded undersides and the folded keel.
  const tail = -45 + bank;
  const wing = 39 + bank;
  c.shadowOffsetY = 5 * scale;
  c.shadowBlur = 12 * scale;
  polygon(c, "#27202d", -79, tail, 81, 0, -57, wing, -43, 22, -53, 29, -46, -3);
  c.shadowColor = "transparent";
  polygon(c, gradient(c, tail, 0, "#fffef7", "#d4cfc5"), -79, tail, 81, 0, -46, -3);
  polygon(c, "#766d74", -46, -3, 81, 0, -53, 29);
  polygon(c, "#c2b9ae", -25, -5, 81, 0, -53, 29);
  polygon(c, gradient(c, -5, wing, "#fffef8", "#fffceb", "#e7dccc"), -25, -5, 81, 0, -57, wing);
  polygon(c, "#ffffff", -25, -5, 81, 0, -26, -3);
  // A tiny turned-down corner echoes the yellow patch on No. 87's boat.
  c.translate(-56, tail * .74);
  c.rotate(.23);
  polygon(c, "#392f3d54", 1, 2, 20, 2, 20, 16, 15, 21, 1, 21);
  polygon(c, canary, 0, 0, 19, 0, 19, 14, 14, 19, 0, 19);
  polygon(c, "#fffeb2", 14, 19, 14, 14, 19, 14);
  c.restore();
}

/** The middle of each film doubles as its still print. */
export function createArtwork(subject: "stamp" | World, paper: boolean) {
  const street = subject === "stamp" ? printStreet(paper) : null;
  let layers: HTMLCanvasElement[] | undefined;
  let opening: Brush | undefined;
  return (c: Brush, t: number) => {
    const { width, height } = c.canvas;
    c.save();
    c.resetTransform();
    if (subject === "stamp") {
      // Fold early, then give the boat time to sail in the light. Dissolve
      // back to the canal during the last beat for continuous playback.
      const progress = .1 + .9 * t * (1.85 - .85 * t);
      paintCrossing(c, width / height, progress, paper, street);
      if (t > .91) {
        if (opening?.canvas.width !== width || opening.canvas.height !== height) {
          opening = sheet(width, height);
          paintCrossing(opening, width / height, .1, paper, street);
        }
        c.globalAlpha = smoothstep(.91, 1, t);
        c.drawImage(opening.canvas, 0, 0);
      }
    } else {
      if (layers?.[0].width !== width || layers[0].height !== height) {
        layers = cutouts(subject, paper, width, height);
      }
      const w = 1000 * width / height;
      const phase = circle * t;
      c.scale(height / 1000, height / 1000);
      layers.forEach((canvas, i) => {
        // Overscan by the full travel of each cutout to keep every edge filled.
        const depth = [.006, .012, .023, .044][i];
        const dx = w * depth * (.8 * Math.sin(phase) - 1);
        const dy = 1000 * depth * (.35 * Math.cos(phase) - 1);
        c.drawImage(canvas, dx, dy, w * (1 + 2 * depth), 1000 * (1 + 2 * depth));
        if (i === 1 && subject !== "city") reflections(c, w, subject, phase);
        if (i === 2) flight(c, w, t);
      });
      fireflies(c, w, phase, paper);
    }
    c.restore();
  };
}
