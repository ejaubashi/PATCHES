import { pulp } from "@/components/art/stock";
import type { Letter } from "@/domain/letter";
import { gradient, random, type Layer } from "./tools";

type Brush = CanvasRenderingContext2D;

function texture(c: Brush) {
  c.save();
  c.resetTransform();
  c.globalCompositeOperation = "source-atop";
  c.globalAlpha = 0.4;
  c.fillStyle = pulp(c);
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.restore();
}

function shadow(c: Brush, depth: number) {
  c.shadowColor = "#080705a6";
  c.shadowOffsetX = depth * 0.6;
  c.shadowOffsetY = depth;
  c.shadowBlur = depth * 1.5;
}

/** A disc of rough white stock, with fine engraved rays on the sheet behind it. */
function moon(c: Brush, x: number, y: number, radius: number) {
  const rand = random(72);
  c.save();
  c.translate(x, y);
  c.scale(radius, radius);
  const glow = c.createRadialGradient(0, 0, 1, 0, 0, 2.8);
  glow.addColorStop(0, "#fffde755");
  glow.addColorStop(1, "#fffde700");
  c.fillStyle = glow;
  c.fillRect(-3, -3, 6, 6);
  c.strokeStyle = "#fffce7a6";
  c.lineWidth = 0.65 / radius;
  c.beginPath();
  const rays = radius < 55 ? 64 : 112;
  for (let i = 0; i < rays; i++) {
    c.rotate(2 * Math.PI / rays);
    c.moveTo(1.13, 0);
    c.lineTo((i % 4 === 0 ? 1.53 : 1.24) + rand() * 0.15, 0);
  }
  c.stroke();
  c.beginPath();
  c.arc(0, 0, 1.065, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  for (let i = 0; i < 180; i++) {
    const t = Math.PI * i / 90;
    const r = 1 - rand() * 0.012;
    c.lineTo(Math.cos(t) * r, Math.sin(t) * r);
  }
  c.closePath();
  c.fillStyle = gradient(c, -1, 1, "#fffff9", "#eeeade");
  shadow(c, 4);
  c.fill();
  c.restore();
}

/** Banks of overlapping scalloped strips, with thin white lips along their tops. */
function cloud(c: Brush, x: number, y: number, width: number, height: number, tone: string) {
  c.save();
  c.translate(x, y);
  c.scale(width / 300, height / 50);
  c.beginPath();
  c.moveTo(-150, 0);
  c.bezierCurveTo(-128, -1, -128, -12, -105, -9);
  c.quadraticCurveTo(-98, -22, -79, -17);
  c.quadraticCurveTo(-61, -41, -38, -31);
  c.bezierCurveTo(-16, -61, 20, -54, 35, -28);
  c.quadraticCurveTo(64, -32, 75, -15);
  c.quadraticCurveTo(98, -22, 111, -8);
  c.quadraticCurveTo(117, -5, 150, -3);
  c.save();
  shadow(c, 4);
  c.fillStyle = tone;
  c.fill();
  c.restore();
  c.strokeStyle = "#fffdf3b3";
  c.lineWidth = 40 / height;
  c.stroke();
  c.clip();
  c.strokeStyle = "#17161040";
  c.beginPath();
  for (let i = -150; i < 150; i += 900 / width) {
    c.moveTo(i, 1);
    c.lineTo(i + 8, -15);
  }
  c.stroke();
  c.restore();
}

export function drawPaperSky(c: Brush, w: number, h: number) {
  const rand = random(19);
  const portrait = w < h;
  const x = w * (portrait ? 0.16 : 0.18);
  // Short screens put the heading closer to the top edge of the page.
  const short = h < 750;
  const y = h * (portrait ? (short ? 0.158 : 0.188) : (h < 600 ? 0.28 : 0.33));
  const r = Math.min(w * 0.071, h * (short ? 0.065 : 0.091));
  c.fillStyle = gradient(c, 0, h * 0.56, "#141417", "#29292b", "#494848", "#8d8a85", "#edeae2");
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 2200; i++) {
    const sx = rand() * w;
    const sy = rand() * h * 0.46;
    const size = rand() ** 3;
    c.fillStyle = i % 4 === 0 ? "#fffdf1" : "#fffdf18c";
    c.beginPath();
    if (size > 0.95) {
      c.moveTo(sx, sy - 5);
      c.quadraticCurveTo(sx, sy, sx + 3.5, sy);
      c.quadraticCurveTo(sx, sy, sx, sy + 5);
      c.quadraticCurveTo(sx, sy, sx - 3.5, sy);
      c.quadraticCurveTo(sx, sy, sx, sy - 5);
    } else c.arc(sx, sy, 0.4 + size, 0, 2 * Math.PI);
    c.fill();
  }
  moon(c, x, y, r);

  // The moon and foreground reflections stay aligned at both aspect ratios.
  cloud(c, x - r * 1.2, y + r * 0.82, r * 3.6, r * 0.52, "#979590");
  cloud(c, x + r * 1.08, y + r * 0.98, r * 2.5, r * 0.22, "#696765");
  cloud(c, w * 0.83, h * 0.37, w * 0.44, h * 0.047, "#95928d");
  cloud(c, w * 0.62, h * 0.4, w * 0.33, h * 0.031, "#666562");
  cloud(c, w * 0.04, h * 0.49, w * 0.46, h * 0.062, "#d0cdc5");
  cloud(c, w * 0.2, h * 0.52, w * 0.57, h * 0.055, "#9d9b96");
  cloud(c, w * 0.98, h * 0.51, w * 0.58, h * 0.068, "#c8c5bd");
  const swift = new Path2D("M-12 -6 Q-5 -7 0 -2 Q4 -8 12 -7 Q4 -6 0 2 Q-4 -5 -12 -6Z");
  for (const [dx, dy, scale] of [[0.38, -0.29, 1], [0.85, 0.12, 0.74], [-0.06, 0.02, 0.58]]) {
    c.save();
    c.translate(x + r * dx, y + r * dy);
    c.rotate(-0.2 + dy);
    c.scale(scale * r / 61, scale * r / 61);
    c.fillStyle = "#212020";
    c.fill(swift);
    c.restore();
  }
  texture(c);
}

// Values of the ink, dark stock, midtones, ivory and white in each scene.
// The high red content of the city and the cool forest require different inks.
const inks = {
  city: [5, 35, 91, 135, 174, 211, 235, 248, 252],
  coast: [12, 45, 80, 107, 153, 182, 214, 240, 252],
  forest: [11, 33, 75, 120, 166, 190, 213, 239, 251],
};

/** Print the existing geometry once, keeping the transparent cutouts and depth motion. */
export function printLayer(c: Brush, world: Letter["world"], layer: Layer) {
  const { width, height } = c.canvas;
  const scale = c.getTransform().a;
  const pixels = c.getImageData(0, 0, width, height);
  const data = pixels.data;
  const tones = inks[world];
  const table = new Uint8Array(256);
  const hatch = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    const band = i >> 5;
    const tint = (i % 32) / 32;
    const shade = tones[band] * (1 - tint) + tones[band + 1] * tint;
    table[i] = shade;
    // The lines fade into the ink and taper off on the light side of a fold.
    hatch[i] = shade - Math.max(0, Math.min(28, (shade - 28) * 0.42, (205 - shade) * 0.48));
  }
  // Work upwards so the edge sample is always drawn from the original layer.
  const pitch = Math.max(3, Math.round(3.2 * scale));
  const above = Math.max(1, Math.round(scale)) * width * 4;
  for (let y = height - 1; y >= 0; y--) {
    let slash = y % pitch;
    for (let i = y * width * 4, end = i + width * 4; i < end; i += 4) {
      if (++slash === pitch) slash = 0;
      if (!data[i + 3]) continue;
      const tint = (data[i] + 2 * data[i + 1] + data[i + 2]) >> 2;
      const shade = slash ? table[tint] : hatch[tint];
      const lip = i < above ? 0 : Math.max(0, data[i + 3] - data[i - above + 3]);
      const value = shade + (242 - shade) * lip / 420;
      data[i] = value + 1;
      data[i + 1] = value;
      data[i + 2] = value - 3;
    }
  }
  c.putImageData(pixels, 0, 0);
  texture(c);
  c.save();
  c.resetTransform();
  c.globalCompositeOperation = "destination-over";
  shadow(c, scale * (layer === "near" ? 7 : 4));
  c.drawImage(c.canvas, 0, 0);
  c.restore();
}
