import { gradient, polygon, random, type Layer } from "./tools";

type Paint = string | CanvasGradient;

export function drawCity(c: CanvasRenderingContext2D, w: number, h: number, layer: Layer) {
  const rand = random(211);
  const mobile = w < h;
  const unit = Math.min(w / 980, h / 660);
  function rect(color: Paint, x: number, y: number, width: number, height: number) {
    c.fillStyle = color;
    c.fillRect(x, y, width, height);
  }
  function disk(color: Paint, x: number, y: number, radius: number) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.fill();
  }
  function line(color: string, width: number, ...points: number[]) {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = width;
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i+1]);
    c.stroke();
  }

  function clocktower() {
    c.save();
    c.translate(w * (mobile ? 0.897 : 0.835), h * (mobile ? 0.15 : 0.208));
    c.scale(unit, unit);
    const roof = "#272041";
    const bronze = "#a55552";
    const gold = "#ffc87d";
    const stone = "#563152";
    // Steeple, finial, belfry and projecting cornices.
    line(roof, 1.6, 0, 0, 0, 40);
    disk(gold, 0, 7, 2.8);
    polygon(c, roof, 0, 12, 4, 45, 9, 61, 17, 74, -17, 74, -8, 61, -4, 45);
    polygon(c, bronze, 0, 12, -1, 52, -8, 74, -17, 74, -8, 61, -4, 45);
    rect(roof, -12, 73, 24, 21);
    for (let i = -1; i < 2; i++) rect(gold, i * 7 - 2, 77, 3.6, 13);
    polygon(c, roof, -14, 92, 14, 92, 25, 106, -25, 106);
    polygon(c, bronze, -14, 92, -6, 92, -12, 106, -25, 106);
    const height = h / unit * .55;
    rect(gradient(c, 160, height, stone, "#91536b"), -21, 106, 42, height);
    rect(gradient(c, 165, height, roof, "#703d61"), 11, 106, 10, height);
    rect(bronze, -21, 106, 3, height);
    for (let y = 206; y < height; y += 54) {
      rect(roof, -23, y, 46, 3);
      for (let i = -1; i < 2; i++) rect(i === 1 ? "#ffb464" : roof, i * 8 - 7, y + 9, 3, 12);
    }
    for (const y of [106, 149, 153]) {
      rect(roof, -24, y, 48, 3);
      rect("#d7795c", -24, y, 36, 0.9);
    }
    for (let i = -1; i < 2; i++) rect(gold, i * 8 - 7, 161, 3, 21);
    c.translate(-4, 128);
    disk(roof, 0, 0, 15);
    c.shadowColor = "#ffb14f";
    c.shadowBlur = 12 * unit;
    disk("#ffe1a3", 0, 0, 12.8);
    c.shadowBlur = 0;
    for (let hour = 0; hour < 12; hour++) {
      rect(bronze, -0.5, 9, 1, 2.4);
      c.rotate(Math.PI / 6);
    }
    line(roof, 1.5, -5, -4, 0, 0, 7, -5);
    c.restore();
  }

  function block(y: number, size: number, face: string, roof: string, detail: boolean) {
    for (let x = -size; x < w;) {
      const width = size * (0.66 + 0.72 * rand());
      const level = y + (rand() - 0.5) * size * 1.2;
      const peak = level - (0.18 + rand() * 0.31) * width;
      const offset = width * (0.1 + 0.3 * rand());
      const side = width * 0.23;
      rect(gradient(c, level, level + size * 2.4, face, roof), x, level, width + 1, h);
      rect("#160f393d", x + width - side, level, side, h);
      polygon(c, roof, x - 2, level, x + offset, peak, x + width * 0.78, peak, x + width + 2, level);
      polygon(c, "#ffb37c3a", x - 2, level, x + offset, peak, x + side, level);
      rect(roof, x + width * 0.57, peak - 0.12 * size, size * 0.085, size * 0.16);
      rect(roof, x + width * 0.56, peak - 0.13 * size, size * 0.11, size * 0.04);
      if (detail) {
        rect("#ffb67f70", x, level, width, 1.1);
        rect(roof, x - 2, level + 1, width + 4, 2.4);
        if (rand() > 0.6) {
          line(roof, 1, x + side, peak, x + side, peak - 22 * unit);
          for (let i = 0; i < 3; i++) {
            const ty = peak - unit * (20 - i * 4);
            line(roof, 0.9, x + side - 7 * unit, ty, x + side + 7 * unit, ty - 3 * unit);
          }
        }
      }
      const cols = Math.max(2, Math.floor(width / size * 5));
      const spacing = width / cols;
      const rows = Math.ceil((h - level) / (spacing * 1.6));
      for (let row = 0; row < rows; row++) {
        const wy = level + spacing * (0.64 + row * 1.6);
        for (let col = 0; col < cols; col++) {
          const wx = x + (col + 0.3) * spacing;
          const lit = rand() < 0.36;
          const color = lit ? (rand() > 0.6 ? "#ffac54" : "#ffda8b") : roof;
          const ww = spacing * 0.42;
          const wh = spacing * 0.78;
          if (detail && lit) {
            c.shadowColor = "#ff8747";
            c.shadowBlur = ww * 1.2;
          }
          rect(color, wx, wy, ww, wh);
          c.shadowBlur = 0;
          if (detail) {
            rect(roof, wx + ww * 0.45, wy, 1, wh);
            rect(roof, wx, wy + wh * 0.34, ww, 0.9);
            rect(roof, wx - 1.4, wy + wh, ww + 2.8, 1.8);
            if (rand() > 0.65) rect("#37163488", wx, wy, ww, wh * 0.62);
          }
        }
      }
      x += width;
    }
  }

  if (layer === "far") {
    c.globalAlpha = 0.42;
    block(0.52 * h, 26 * unit, "#aa5262", "#864565", false);
    c.globalAlpha = 0.74;
    block(0.57 * h, 44 * unit, "#9d5064", "#663556", false);
    c.globalAlpha = 1;
    clocktower();
    block(0.618 * h, 62 * unit, "#80405a", "#492c52", false);
  }
  if (layer === "middle") {
    block(0.709 * h, 95 * unit, "#533050", "#31234c", true);
    block(0.84 * h, 147 * unit, "#322348", "#1a1a39", true);
  }
  if (layer !== "near") return;

  // Wrought-iron balcony and a pair of empty chairs, cut from one dark sheet.
  const ink = "#100e26";
  const edge = "#614055";
  const rail = h * 0.797;
  for (let x = 0; x < w; x += 22 * unit) {
    rect(ink, x, rail, 2.9 * unit, h);
    disk(ink, x + unit, rail + 12 * unit, unit * 3);
    polygon(c, ink, x + unit, rail + unit * 19, x + 5 * unit, rail + unit * 34,
      x + unit, rail + 48 * unit, x - 3 * unit, rail + 34 * unit);
  }
  rect(ink, 0, rail, w, unit * 7);
  rect(edge, 0, rail, w, 1);
  rect(ink, 0, h * 0.948, w, h);
  c.save();
  c.translate(w * 0.17, h * 0.96);
  c.scale(unit, unit);
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    line(ink, 4, 34, 0, 80, -53, 89, -107);
    line(ink, 4, 80, 0, 45, -49);
    for (const t of [0, 10, 20]) line(ink, 7, 54 - t / 5, -104 + t, 89 - t / 5, -104 + t);
    line(ink, 6, 32, -51, 82, -51);
    c.restore();
  }
  rect(ink, -40, -74, 80, 6);
  rect(ink, -4, -70, 8, 70);
  rect(ink, -18, -5, 36, 8);
  rect(ink, -19, -85, 10, 12);
  rect(ink, 12, -85, 10, 12);
  rect("#ffb357", -2, -89, 5, 15);
  c.shadowBlur = 10;
  c.shadowColor = "#ffab39";
  disk("#fff5c3", 0, -93, 2.5);
  c.restore();

  // Two little strings of lights suspended above the terrace.
  for (const flip of [false, true]) {
    c.save();
    if (flip) { c.translate(w, 0); c.scale(-1, 1); }
    c.beginPath();
    const length = w * (mobile ? 0.37 : 0.32);
    for (let i = 0; i <= 160; i++) {
      const x = length * i / 160;
      const y = h * ((mobile ? 0.092 : 0.162) + 0.052 * Math.sin(i / 38) - (i / 160) ** 2 * 0.21);
      c.lineTo(x, y);
      if (i % 16 === 5 && y > 0) {
        c.save();
        c.translate(x, y);
        c.rotate(rand() - 0.5);
        const size = Math.max(1.7, unit * 3.5);
        rect(ink, -size * 0.6, 0, size * 1.2, size * 2);
        // Path2D leaves the cable's current path intact.
        const bulb = new Path2D();
        bulb.ellipse(0, size * 2.7, size, size * 1.3, 0, 0, Math.PI * 2);
        c.shadowBlur = size * 5;
        c.shadowColor = "#ffac36";
        c.fillStyle = "#ffdd89";
        c.fill(bulb);
        c.fill(bulb);
        c.restore();
      }
    }
    c.strokeStyle = ink;
    c.lineWidth = 1.6;
    c.stroke();
    c.restore();
  }
}
