import { gradient, random, type Layer } from "./tools";

type Brush = CanvasRenderingContext2D;
type Ink = string | CanvasGradient;

function cut(ctx: Brush, fill: Ink, shape: string) {
  ctx.fillStyle = fill;
  ctx.fill(new Path2D(shape));
}

function glow(ctx: Brush, x: number, y: number, radius: number, color: string) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, "transparent");
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** Folds in the rock face alternate between the moonlit paper and its dark backing. */
function summit(ctx: Brush, x: number, y: number, width: number, height: number, haze: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 100, height / 100);
  ctx.shadowColor = "#092a3c48";
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 4;
  ctx.shadowBlur = 7;
  const outline = "M-80 100 -59 63 -46 55 -32 34 -23 30 0 0 13 10 21 24 31 29 49 57 60 61 78 100Z";
  cut(ctx, gradient(ctx, 0, 94, "#276072", "#78bab0"), outline);
  ctx.shadowColor = "transparent";
  cut(ctx, gradient(ctx, 0, 84, "#a9e3cb", "#499a9b"),
    "M0 0 -23 30 -32 34 -46 55 -59 63 -80 100 -12 100 -7 76 -14 59 -3 47 -10 42 -2 32 -5 22Z");
  cut(ctx, "#20536680", "M0 0 9 23 5 35 33 65 19 39 15 26 12 23ZM-5 22 -2 32 19 70 7 39Z");
  cut(ctx, "#d0f9d99e", "M-5 22 -33 56 -39 60 -49 76 -24 52 -20 47 -14 46ZM-22 31 -44 54 -31 36Z");
  cut(ctx, "#bbede2", "M0 0 13 10 21 24 12 16 15 25 7 16 5 24 2 15 -2 8Z");
  cut(ctx, "#fff7cd", "M0 0 -23 30 -12 19 -16 29 -6 15 -7 23 -4 17 -1 19 3 10Z");
  if (haze) {
    ctx.globalAlpha = haze;
    cut(ctx, "#d0e7c2", outline);
  }
  ctx.restore();
}

function pine(ctx: Brush, x: number, y: number, size: number, ink: Ink, rng: () => number) {
  const tiers = size > 90 ? 14 : 7;
  const radius = size * (0.12 + rng() * 0.1);
  // Steeper lower branches give the near trees weight.
  ctx.fillStyle = ink;
  ctx.fillRect(x - size * 0.011, y - size * 0.8, size * 0.022, size * 0.8);
  for (const side of [-1, 1]) {
    const reach = radius * side;
    const top = y - size;
    ctx.beginPath();
    ctx.moveTo(x, top);
    for (let i = 1; i <= tiers; i++) {
      const t = i / tiers;
      const bough = reach * Math.pow(t, 0.82) * (0.75 + rng() * 0.3);
      const base = top + size * (0.055 + 0.76 * t);
      ctx.lineTo(x + bough * 0.72, base - size * 0.025);
      ctx.lineTo(x + bough * 0.61, base - size * 0.025);
      ctx.lineTo(x + bough, base + size * rng() * 0.022);
      ctx.lineTo(x + bough * 0.38, base - size * 0.017);
    }
    ctx.lineTo(x, y - size * 0.12);
    ctx.fill();
  }
}

/** Sunlight caught in narrow banks of fog. */
function mist(ctx: Brush, x: number, y: number, width: number, height: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 100, height / 100);
  cut(ctx, gradient(ctx, 0, 74, "#e0f9c996", "#c5e0b200"),
    "M0 0 C19 6 29 44 66 40 Q54 45 45 43 Q74 59 100 59 L100 100 H0Z");
  cut(ctx, "#ffecab38", "M0 41 Q28 66 44 64 Q16 64 0 50Z M23 29 Q36 40 60 45 Q35 43 23 29Z");
  ctx.restore();
}

function alpineLake(ctx: Brush, w: number, h: number, portrait: boolean) {
  const rng = random(484);
  const lake = h * 0.61;
  summit(ctx, w * 0.35, h * 0.38, w * 0.31, h * 0.27, 0.38);
  summit(ctx, w * 0.08, h * (portrait ? 0.32 : 0.41), w * 0.33, h * 0.34, 0.16);
  summit(ctx, w * 0.64, h * 0.33, w * 0.4, h * 0.39, 0.21);
  summit(ctx, w * 0.825, h * (portrait ? 0.114 : 0.218), w * (portrait ? 0.62 : 0.4), h * 0.51, 0);
  mist(ctx, 0, h * 0.447, w * 0.54, h * 0.19);
  mist(ctx, w, h * (portrait ? 0.174 : 0.33), -w * 0.51, h * 0.25);

  // The reflected moon is an irregular column of paper-thin ripples.
  ctx.fillStyle = gradient(ctx, lake, h, "#aaddc2", "#124357");
  ctx.fillRect(0, lake, w, h - lake);
  const moonX = w * (portrait ? 0.16 : 0.18);
  glow(ctx, moonX, lake, w * 0.11, "#fff6bfbf");
  for (let i = 0; i < 215; i++) {
    const y = rng();
    const x = (rng() - 0.5) * (rng() * 0.4 + 0.022);
    ctx.fillStyle = Math.abs(x) < 0.04 ? "#fffac698" : "#1e818640";
    ctx.fillRect(moonX + w * x, lake + y * h * 0.31, w * rng() * 0.025, h * 0.002);
  }
  ctx.fillStyle = "#558f88";
  ctx.fillRect(0, lake - 1, w, 2);
  const step = Math.max(2, w / 700);
  for (let x = 0; x < w; x += step) {
    const rise = h * (0.038 + 0.021 * Math.cos(x * 13 / w) + 0.014 * Math.sin(x * 42 / w));
    const size = rise * (0.8 + rng() * 0.55);
    pine(ctx, x, lake, size, "#467e78", rng);
    ctx.fillStyle = "#28696b4a";
    ctx.fillRect(x, lake, step, size * 0.56);
  }
  for (let i = 0; i < 50; i++) {
    ctx.fillStyle = "#9cd7b9b3";
    ctx.fillRect(rng() * w, lake + h * rng() * 0.044, w * (0.02 + rng() * 0.2), h * 0.0025);
  }
  mist(ctx, 0, h * 0.54, w * 0.4, h * 0.105);
}

/** A pitched roof, cedar siding and an amber lamp behind each window. */
function cabin(ctx: Brush, x: number, y: number, width: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 100, width / 100);
  cut(ctx, "#e4ece044", "M-25 -50 C-44 -71 -1 -70 -15 -92 Q-17 -98 -27 -105 C20 -82 -40 -65 -21 -50Z");
  cut(ctx, "#1c3840", "M-42 2 V-33 L-14 -59 40 -32 V5Z");
  cut(ctx, "#714c3b", "M-42 2 V-32 L-14 -59 9 -30 V5Z");
  ctx.fillStyle = "#341f2288";
  for (let i = -29; i < 0; i += 4) ctx.fillRect(-42, i, 82, 0.9);
  cut(ctx, "#132a34", "M-51 -28 -15 -66 26 -64 52 -25 6 -29 -14 -55 -48 -25Z M-28 -49V-67H-20V-48Z");
  cut(ctx, "#55807c", "M-15 -66 26 -64 51 -28 10 -30Z");
  cut(ctx, "#bfe5be", "M-52 -28 -15 -66 26 -64 -14 -62Z");
  cut(ctx, "#19323a", "M-25 2V-24H-11V2Z");
  for (const [cx, cy, r] of [[-16, -39, 3], [-33, -17, 5], [-2, -17, 5], [22, -15, 6], [34, -15, 4]]) {
    glow(ctx, cx, cy, r * 4.5, "#ff971bea");
    ctx.fillStyle = "#ffde7b";
    ctx.fillRect(cx - r * 0.7, cy - r, 1.4 * r, 2 * r);
    ctx.fillStyle = "#b06426";
    ctx.fillRect(cx - r * 0.7, cy - 1, 1.4 * r, 0.7);
    ctx.fillRect(cx - 0.3, cy - r, 0.6, 2 * r);
  }
  glow(ctx, -17, -4, 33, "#ffb14567");
  ctx.restore();
}

function headland(ctx: Brush, w: number, h: number, portrait: boolean) {
  const rng = random(674);
  const cabinX = w * (portrait ? 0.837 : 0.831);
  const cabinY = h * (portrait ? 0.265 : 0.656);
  const size = Math.min(w * (portrait ? 0.18 : 0.105), h * 0.185);
  const slope = (x: number) => cabinY + Math.pow(Math.max(0, 0.86 - x / w), 2) * h * (portrait ? 4.2 : 1.32);
  const hill = gradient(ctx, cabinY - size, cabinY + size, "#286565", "#143f47");
  const count = 140;
  for (let i = 0; i < count; i++) {
    const x = w * (0.32 + i * 0.005);
    const small = Math.abs(x - cabinX) < size * 0.57;
    pine(ctx, x, slope(x) + size * 0.025, size * (0.2 + rng() * (small ? 0.23 : 0.87)), hill, rng);
  }
  ctx.beginPath();
  ctx.moveTo(w, h);
  for (let i = count; i >= 0; i--) {
    const x = w * (0.32 + i * 0.005);
    ctx.lineTo(x, slope(x) - rng() * size * 0.03);
  }
  ctx.lineTo(w * 0.32, h);
  ctx.fillStyle = hill;
  ctx.fill();
  if (portrait) {
    ctx.save();
    ctx.scale(w / 100, h / 100);
    cut(ctx, "#164d53", "M100 29 Q93 44 66 64 L100 57Z");
    cut(ctx, "#246369", "M100 33 Q95 47 82 59 L96 37Z");
    cut(ctx, "#103a43", "M100 47 Q94 53 89 56 L82 70 L100 61Z");
    ctx.restore();
    mist(ctx, w, h * 0.422, -w * 0.47, h * 0.26);
  }
  cabin(ctx, cabinX, cabinY, size);
  glow(ctx, cabinX - size * 0.15, cabinY, size * 0.69, "#fcc75058");
  for (let i = 0; i < 10; i++) {
    const x = cabinX - size * (0.11 + 0.05 * i);
    ctx.fillStyle = "#ffc96693";
    ctx.fillRect(x - rng() * size * 0.17, slope(x) + i * size * 0.04, size * rng() * 0.18, 1.5);
  }
}

/** Bent paper fronds. Each leaf catches a thin glint along its folded spine. */
function frond(ctx: Brush, x: number, y: number, size: number, angle: number, rng: () => number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size / 100, size / 100);
  cut(ctx, "#042432", "M-1 0 Q10 -50 -3 -100 Q12 -45 1 0Z");
  for (let i = 0; i < 10; i++) {
    const sign = i % 2 ? 1 : -1;
    const t = i / 10;
    ctx.save();
    ctx.translate(4 * Math.sin(t * Math.PI) - t, -89 * t);
    ctx.scale(sign * (1 - 0.55 * t), 1 - 0.4 * t);
    ctx.rotate(0.55 - rng() * 0.72);
    cut(ctx, "#082533", "M0 0Q-3 -18 23 -30Q23 -8 0 0Z");
    cut(ctx, "#38707077", "M0 0Q-3 -18 23 -30Z");
    ctx.restore();
  }
  ctx.restore();
}

function treeLine(ctx: Brush, w: number, h: number, portrait: boolean) {
  const rng = random(17);
  for (let row = 0; row < 3; row++) {
    const ink = ["#18515a", "#103b46", "#082c36"][row];
    const count = [126, 62, 28][row];
    const ground = (t: number) => h * (0.78 + row * 0.115 + 0.039 * Math.sin(17 * t)
      + (t < 0.4 ? 0.088 * Math.sin(8 * t) : 0));
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= count; i++) ctx.lineTo((i / count) * w, ground(i / count));
    ctx.lineTo(w, h);
    ctx.fillStyle = ink;
    ctx.shadowColor = "#0e2c3859";
    ctx.shadowOffsetY = -8;
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowColor = "transparent";
    for (let i = 0; i < count; i++) {
      const t = (i + rng()) / count;
      const size = h * (0.065 + row * 0.074) * (0.52 + rng() * 0.83);
      pine(ctx, t * w, ground(t) + size * 0.16, size, ink, rng);
    }
  }
  // Frame the edges without obscuring the moon or the cabin.
  const extent = Math.min(h, w * 0.9);
  for (const [t, factor] of [[0.08, 0.49], [0.953, 0.61], [0.021, 0.77], [0.997, 0.82]]) {
    pine(ctx, w * t, h, extent * (portrait ? 0.84 : 1) * factor, "#08242f", rng);
  }
  for (const side of [-1, 1]) {
    const corner = side === 1 ? 0 : w;
    for (let i = 0; i < 8; i++) {
      frond(ctx, corner + side * extent * i * 0.043, h + 20,
        extent * (0.095 + 0.19 * rng()), side * (0.85 - rng() * 1.42), rng);
    }
  }
  for (let i = 0; i < 28; i++) {
    const x = rng() * w;
    const y = h * (0.76 + 0.22 * rng());
    glow(ctx, x, y, 13, "#e0fa7766");
    ctx.fillStyle = "#f6ffc5";
    ctx.fillRect(x, y, 2, 2);
  }
}

/** Three independently moving layers in the letter's paper theatre. */
export function drawForest(ctx: Brush, width: number, height: number, layer: Layer): void {
  const portrait = height > width;
  ctx.save();
  if (layer === "far") alpineLake(ctx, width, height, portrait);
  if (layer === "middle") headland(ctx, width, height, portrait);
  if (layer === "near") treeLine(ctx, width, height, portrait);
  ctx.restore();
}
