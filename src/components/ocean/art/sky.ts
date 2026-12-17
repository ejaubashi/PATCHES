import { createRng, fbm } from "@/domain/random";

import { pulp } from "@/components/art/stock";

type Brush = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function haze(c: Brush, x: number, y: number, rx: number, ry: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const wash = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  wash.addColorStop(0, color);
  wash.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = wash;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

function stars(c: Brush, w: number, h: number, dawn: boolean, paper: boolean) {
  const dust = createRng(1947);
  if (!dawn) {
    // A soft broken trail of stardust in the upper corners.
    for (let i = 0; i < 1650; i++) {
      const t = dust();
      const x = w * (i % 2 ? t * 0.4 : 1 - t * 0.4);
      const y = h * (0.25 - 0.34 * t + (dust() + dust() - 1) * 0.15);
      if (i % 11 === 0) haze(c, x, y, Math.min(60, w / 13), Math.min(40, h / 18), paper ? "#ffffff0b" : "#99beff0c");
      c.fillStyle = paper ? "#ffffff41" : i % 3 ? "#ebfaff4b" : "#ffd5a43a";
      c.fillRect(x, y, 0.75, 0.75);
    }
  }
  const rand = createRng(2156);
  const flare = new Path2D("M0-7Q.45-.35 5 0Q.45.35 0 7Q-.45.35-5 0Q-.45-.35 0-7Z");
  const count = Math.min(2900, 430 + w * h / 590);
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h * 0.41;
    const edge = Math.min(1, 2.9 * Math.abs(x / w - 0.5));
    const size = (0.32 + rand() ** 10 * 1.18) * (0.55 + edge * 0.45);
    const color = paper ? "#ffffff" : i % 4 === 0 ? "#ffc387" : i % 3 === 0 ? "#a4dbff" : "#fff3de";
    c.globalAlpha = (0.24 + rand() * 0.76) * (dawn ? 0.34 : 1) * (1 - y / (h * 0.45));
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, size, 0, TAU);
    c.fill();
    if (size > 1.21) {
      haze(c, x, y, 14, 14, color + "65");
      c.save();
      c.translate(x, y);
      c.fill(flare);
      c.restore();
    }
  }
  c.globalAlpha = 1;
}

// Lines of light incised around the disc. Short irregular cuts become
// full wedges at dawn, as if a second sheet had been lifted away.
function engraving(c: Brush, x: number, y: number, r: number, dawn: boolean) {
  const rand = createRng(336);
  c.save();
  c.translate(x, y);
  const reach = r * (dawn ? 3.2 : 1.48);
  const rays = c.createRadialGradient(0, 0, r, 0, 0, reach);
  rays.addColorStop(0, dawn ? "#ffffffcc" : "#ffffff94");
  if (dawn) rays.addColorStop(.51, "#ffffff2b");
  rays.addColorStop(1, "#ffffff00");
  c.fillStyle = rays;
  const count = dawn ? 83 : 240;
  for (let i = 0; i < count; i++) {
    const a = i / count * TAU;
    const length = dawn ? reach : r + (reach - r) * (.2 + .8 * rand());
    const end = a + TAU / count * (.12 + rand() * .49);
    c.beginPath();
    c.moveTo(r * .85 * Math.cos(a), r * .85 * Math.sin(a));
    c.lineTo(length * Math.cos(a), length * Math.sin(a));
    c.lineTo(length * Math.cos(end), length * Math.sin(end));
    c.fill();
  }
  if (!dawn) {
    c.strokeStyle = "#ffffff9e";
    c.lineWidth = .65;
    for (const distance of [1.035, 1.11, 1.32]) {
      c.beginPath();
      c.arc(0, 0, r * distance, 0, TAU);
      c.stroke();
      c.setLineDash([.8, 3.2]);
    }
  }
  c.restore();
}

// A deckled paper disk with a thin, backlit edge. The ink and marbling are
// registered to its own coordinate system, independent of screen shape.
function lantern(c: Brush, cx: number, cy: number, r: number, dawn: boolean, paper: boolean) {
  const rand = createRng(712);
  c.save();
  c.translate(cx, cy);
  c.scale(r / 100, r / 100);
  const edge = new Path2D();
  for (let i = 0; i < 480; i++) {
    const a = i / 480 * TAU;
    const radius = paper
      ? 99 + rand() * 1.7 + 4 * (fbm(i * .05, 0, 27) - .5)
      : 99.7 + rand() * 0.76;
    edge.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
  }
  edge.closePath();
  const face = c.createLinearGradient(-24, -98, 10, 58);
  face.addColorStop(0, paper ? "#ffffff" : dawn ? "#fffdda" : "#ffffeb");
  face.addColorStop(0.52, paper ? (dawn ? "#ffffff" : "#f7f7f7") : dawn ? "#fff9be" : "#ffeab5");
  face.addColorStop(1, paper ? (dawn ? "#eeeeee" : "#c2c2c2") : dawn ? "#ffbd58" : "#f9ae87");
  c.fillStyle = face;
  c.shadowBlur = 20;
  c.shadowColor = paper ? "#ffffffdc" : "#ffe5a99c";
  c.fill(edge);
  c.shadowBlur = 0;
  c.strokeStyle = paper ? "#ffffff" : "#fffde2";
  c.lineWidth = 1.2;
  c.stroke(edge);
  c.clip(edge);

  if (!dawn) {
    // Layered cutouts for the lunar seas, ringed with finer impact craters.
    const basins = [
      "M-81-59L-77-40-66-36-57-50-47-51-53-71-41-79-14-75-7-68 1-65 4-43-5-29-14-24-27-29-42-20-62-23-61-8-72-9-67 4-80 14-99-9-103-36Z",
      "M16-67L34-60 39-48 33-38 27-35 42-32 58-43 70-35 63-24 75-14 56-3 46-9 49-20 27-19 18-31 6-37 4-53Z",
      "M-68 3L-48-4-40 3-32 5-24-7-17-1-12 21-23 27-32 20-40 29-51 26-51 16-63 13Z",
      "M76-58L89-57 90-43 78-43 72-49Z",
    ];
    for (const shape of basins) {
      const basin = new Path2D(shape);
      c.fillStyle = paper ? "#24242436" : "#a2636424";
      c.fill(basin);
      c.strokeStyle = paper ? "#ffffffa4" : "#ffda8d7a";
      c.lineWidth = 1.2;
      c.stroke(basin);
    }
    for (let i = 0; i < 175; i++) {
      const x = rand() * 200 - 100, y = rand() * 144 - 100;
      const radius = 0.7 + rand() ** 3 * 5.3;
      c.fillStyle = paper ? "#ffffffaf" : "#fffee664";
      c.beginPath();
      c.arc(x, y + radius * 0.35, radius, 0, TAU);
      c.fill();
      c.fillStyle = paper ? "#25252538" : "#a05d5329";
      c.beginPath();
      c.arc(x, y, radius, 0, TAU);
      c.fill();
    }
  }
  // Fine pulp and raised fibres catching the light.
  for (let i = 0; i < 1450; i++) {
    const x = rand() * 200 - 100, y = rand() * 150 - 100;
    c.strokeStyle = paper ? (i % 3 ? "#ffffffcc" : "#0a0a0a44") : i % 3 ? "#fffef1b5" : "#b1694d40";
    c.lineWidth = rand() * 0.8;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (rand() - 0.5) * 5, y + (rand() - 0.5) * 3);
    c.stroke();
  }
  c.restore();
}

function banks(c: Brush, w: number, h: number, dawn: boolean, paper: boolean) {
  const rand = createRng(402);
  // Layers of thin silk-paper cloud, alternating from each side of the print.
  const colors = paper
    ? (dawn ? ["#888888", "#c5c5c5", "#9d9d9d", "#acacac"] : ["#292929", "#474747", "#0f0f0f", "#696969"])
    : dawn
      ? ["#b04969", "#d65366", "#995071", "#c8616c"]
      : ["#293467", "#324379", "#171d49", "#43457a"];
  function ribbon(x: number, y: number, length: number, depth: number, index: number, opacity: number) {
    const seed = Math.floor(rand() * 300);
    const body = new Path2D();
    const steps = 130;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const crest = Math.sin(t * Math.PI) * (1.75 - 1.55 * t);
      const n = fbm(t * 11, 0, seed, 4);
      body.lineTo(x + t * length, y - depth * crest * (n * n + 0.17));
    }
    const rim = new Path2D(body);
    body.quadraticCurveTo(x + length * 0.36, y + depth * 0.17, x, y);
    const color = colors[index];
    const wash = c.createLinearGradient(0, y - depth * 0.6, 0, y);
    wash.addColorStop(0, color);
    wash.addColorStop(0.8, color + "d5");
    wash.addColorStop(1, color + "54");
    c.globalAlpha = opacity;
    c.fillStyle = wash;
    if (paper) {
      c.save();
      c.translate(0, Math.min(5, depth * .14));
      c.fillStyle = "#00000086";
      c.fill(body);
      c.restore();
    }
    c.fill(body);
    c.strokeStyle = paper ? "#ffffffdd" : dawn ? "#ffd391" : "#a6ceff91";
    c.lineWidth = 0.8;
    c.stroke(rim);
  }
  for (const dir of [-1, 1]) {
    const x = dir === 1 ? 0 : w;
    const reach = dir * w;
    for (let i = 0; i < 14; i++) {
      const distance = i / 14;
      const y = h * (0.30 + rand() * 0.05 + distance * 0.14);
      const extent = 0.2 + rand() * 0.2;
      const depth = Math.min(h, w * 0.83) * (0.125 - distance * 0.09) * rand();
      ribbon(x - reach * 0.14, y, reach * (extent + 0.14), depth, i % 4, 0.84);
      ribbon(x + reach * rand() * 0.17, y + 3, reach * 0.21, depth * 0.17, i % 4, 0.42);
    }
  }
  ribbon(-w * 0.03, h * 0.212, w * 0.22, h * 0.012, 3, 0.3);
  ribbon(-w * 0.08, h * 0.23, w * 0.39, h * 0.016, 1, 0.26);
  ribbon(w * 1.15, h * 0.225, -w * 0.47, h * 0.018, 2, 0.32);

  // Thin veils drifting across the face.
  ribbon(w * 0.09, h * 0.414, w * 0.4, h * 0.024, 1, 0.62);
  ribbon(w * 0.84, h * 0.449, -w * 0.42, h * 0.015, 3, 0.7);
  ribbon(w * 0.78, h * 0.457, -w * 0.29, h * 0.006, 1, 0.56);
  c.globalAlpha = 1;
}

function birds(c: Brush, w: number, h: number, r: number, paper: boolean) {
  const rand = createRng(320);
  const wing = new Path2D("M-12-5Q-4-6 0 0Q5-6 13-6Q5-4 0 3Q-6-4-12-5Z");
  c.fillStyle = paper ? "#141414" : "#63335b";
  const flock = [[0.52, 0.39], [0.66, 0.364], [0.84, 0.342], [1.01, 0.35], [1.28, 0.319], [1.44, 0.293]];
  for (const [x, y] of flock) {
    c.save();
    c.translate(w * 0.5 + r * x, h * y);
    c.rotate(rand() - 0.58);
    c.scale(r / 140 * (0.42 + rand() * 0.58), r / 140 * (0.3 + rand()));
    c.fill(wing);
    c.restore();
  }
}

export function drawSky(c: Brush, w: number, h: number, dawn: boolean, paper: boolean) {
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h * 0.53);
  c.clip();
  const base = c.createLinearGradient(0, 0, 0, h * 0.48);
  const colors = paper
    ? (dawn
      ? ["#0f0f0f", "#1a1a1a", "#303030", "#808080", "#cecece", "#ffffff"]
      : ["#050505", "#0b0b0b", "#141414", "#242424", "#515151", "#999999"])
    : dawn
      ? ["#171133", "#42204b", "#9d4068", "#f5896e", "#ffcb81", "#ffefaf"]
      : ["#04051a", "#080f32", "#111f53", "#254081", "#645c9c", "#e7acc7"];
  colors.forEach((color, i) => base.addColorStop(i / 5, color));
  c.fillStyle = base;
  c.fillRect(0, 0, w, h * 0.53);
  const x = w / 2, y = h * 0.435, r = Math.min(h * 0.145, w * 0.24);
  if (!dawn) {
    haze(c, w * 0.1, h * 0.29, w * 0.4, h * 0.19, paper ? "#dcdcdc28" : "#14a9bf69");
    haze(c, w * 0.91, h * 0.22, w * 0.27, h * 0.2, paper ? "#ffffff1c" : "#6149ce65");
  }
  stars(c, w, h, dawn, paper);
  haze(c, x, y, r * 2.8, r * 2.15, paper ? (dawn ? "#ffffffce" : "#ffffff54") : dawn ? "#fff698bf" : "#96c9ff80");
  haze(c, x, y, r * 1.72, r * 1.67, paper ? "#ffffff4d" : "#fff0a973");
  if (paper) engraving(c, x, y, r, dawn);
  lantern(c, x, y, r, dawn, paper);
  banks(c, w, h, dawn, paper);
  haze(c, x, h * 0.47, w * 0.6, h * 0.066, paper ? "#ffffff8c" : dawn ? "#ffda66bf" : "#ffb49994");
  if (dawn) birds(c, w, h, r, paper);
  if (paper) {
    if (dawn) {
      // Keep the upper margin dark for the title as the horizon lights up.
      const shade = c.createLinearGradient(0, .13 * h, 0, .32 * h);
      shade.addColorStop(0, "#05050599");
      shade.addColorStop(1, "#05050500");
      c.fillStyle = shade;
      c.fillRect(0, 0, w, h * .32);
    }
    c.globalAlpha = .48;
    c.fillStyle = pulp(c);
    c.fillRect(0, 0, w, h * .53);
  }
  c.restore();
}
