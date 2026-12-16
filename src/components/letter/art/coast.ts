import { gradient, random, type Layer } from "./tools";

type Paint = string | CanvasGradient;

/** Paths use a shared 1000-unit canvas height; local drawings are anchored to the waterline. */
function paper(ctx: CanvasRenderingContext2D) {
  const wash = (top: number, bottom: number, ...colors: string[]) => gradient(ctx, top, bottom, ...colors);
  function cut(path: string | Path2D, fill: Paint, shadow = 0) {
    ctx.save();
    if (shadow) {
      ctx.shadowColor = "#1b09276b";
      ctx.shadowBlur = shadow;
      ctx.shadowOffsetX = shadow * 0.35;
      ctx.shadowOffsetY = shadow * 0.6;
    }
    ctx.fillStyle = fill;
    ctx.fill(typeof path === "string" ? new Path2D(path) : path);
    ctx.restore();
  }
  function stroke(path: string, color: string, width: number) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(new Path2D(path));
  }
  return { cut, wash, stroke };
}

function sea(ctx: CanvasRenderingContext2D, width: number, sun: number) {
  const { cut, wash } = paper(ctx);
  // Successive islands recede into the haze.
  ctx.save();
  ctx.translate(0, 560);
  ctx.scale(Math.min(1, width / 1450), 1);
  cut("M-60-101L20-117 66-99 94-104 168-79 185-80 250-58 311-50 378-24 394-25 473 2H-60Z",
    wash(-110, 0, "#d68080", "#f09777"));
  cut("M-60-79L37-72 70-56 87-59 115-48 137-49 215-16 225-19 255-5 304 2H-60Z",
    wash(-80, 0, "#97507b", "#cc6972"), 6);
  cut("M-60-50L39-32 48-18 83-16 88-10 118-8 131 2H-60Z", "#85416a", 4);
  ctx.restore();

  ctx.fillStyle = wash(560, 960, "#ffa36c", "#ce6076", "#884772", "#433568", "#212046");
  ctx.fillRect(-50, 560, width + 100, 520);
  const gleam = ctx.createRadialGradient(sun, 555, 0, sun, 555, 340);
  gleam.addColorStop(0, "#fffbb9");
  gleam.addColorStop(0.35, "#ffae618c");
  gleam.addColorStop(1, "#ffae6100");
  ctx.fillStyle = gleam;
  ctx.fillRect(-50, 560, width + 100, 360);

  const rng = random(71);
  for (let i = 0; i < 900; i++) {
    // Short, fine ripples at the horizon, long shards in the foreground.
    const reflected = i >= 570;
    const d = rng() ** 2;
    const y = 560 + 445 * d;
    const x = reflected ? sun + (rng() - rng()) * (80 + d * 310) : rng() * width;
    const length = (5 + rng() * 74) * (d + 0.3);
    const thick = (0.25 + 3 * d) * rng() + 0.6;
    ctx.globalAlpha = reflected ? (1 - d) * 0.9 : 0.15 + rng() * 0.24;
    ctx.fillStyle = reflected ? "#fff5af" : rng() > 0.5 ? "#ffb78d" : "#53295c";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length * 0.3, y - thick);
    ctx.lineTo(x + length, y);
    ctx.lineTo(x + length * 0.5, y + thick * 0.4);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 10; i++) {
    ctx.save();
    ctx.translate(sun + (rng() - rng()) * 125, 568 + 235 * rng());
    const size = rng() * 0.6 + 0.4;
    ctx.scale(size, size);
    cut("M0-9Q1 0 11 0Q1 0 0 9Q-1 0-11 0Q-1 0 0-9Z", "#fffbc5");
    ctx.restore();
  }
}

// The lantern room is the origin. Thin cream strips are the lit edges of folded stock.
function beacon(ctx: CanvasRenderingContext2D) {
  const { cut, wash, stroke } = paper(ctx);
  const beam = ctx.createLinearGradient(0, 0, -420, 0);
  beam.addColorStop(0, "#fff7bbcf");
  beam.addColorStop(1, "#ffe99900");
  cut("M0-6L-420-90V42L0 6Z", beam);
  cut("M-14 32L-34 209H34L14 32Z", "#ffdfb1", 10);
  cut("M-18 66H18L23 109H-23ZM-27 145H27L32 190H-32Z", "#d64237");
  cut("M-2 32H14L34 209H-6Z", "#78335487");
  cut("M9 32H14L34 209H13Z", "#3c244e88");
  cut("M-14 33L-34 209H-31L-11 33Z", "#fff4b298");
  cut("M-15 33H15L17 53-13 39Z", "#55244682");
  cut("M-19 208V179Q-11 171-3 179V208Z", "#4d2145");
  for (let y = 48; y < 150; y += 38) {
    ctx.fillStyle = "#392144";
    ctx.fillRect(-9, y, 5, 10);
    ctx.fillStyle = "#ffc374";
    ctx.fillRect(-9, y + 1, 3, 8);
  }
  // Gallery, balusters and copper roof.
  cut("M-16-16H16V21H-16Z", "#351d3d");
  cut("M-14-12H14V9H-14Z", wash(-12, 9, "#ff9457", "#fff4a8", "#ffb357"));
  stroke("M-6-14V10M6-14V10M-22 20V8H22V20M0-32V-47", "#311d40", 2);
  cut("M-25 20H25V25H21L15 34H-15L-21 25H-25ZM-21-14V-18L0-33 21-18V-14Z", "#331b40", 4);
  cut("M-21-18L0-33-4-18ZM-25 20H25V22H-25Z", "#f47d45");
  cut("M0-46Q9-49 16-43L0-40Z", "#bb3641");
  const glow = ctx.createRadialGradient(-5, 0, 1, -5, 0, 56);
  glow.addColorStop(0, "#fffdee");
  glow.addColorStop(0.17, "#ffed79cd");
  glow.addColorStop(1, "#ff984000");
  ctx.fillStyle = glow;
  ctx.fillRect(-62, -56, 114, 112);
}

function headland(ctx: CanvasRenderingContext2D, width: number, portrait: boolean) {
  const { cut, wash, stroke } = paper(ctx);
  // Keep the house and the tower in proportion as the promontory narrows.
  ctx.save();
  if (portrait) {
    ctx.translate(0, -19);
    ctx.scale(0.48, 0.48);
  }
  cut("M19-4V-44L49-68 86-44H108V0Z", "#fcb886", 6);
  cut("M49-68L73-43V0H116V-43L91-68Z", "#663259");
  cut("M12-40L47-72H92L125-40H72L48-64 20-40Z", "#3f224b");
  cut("M19-42L47-70H91L48-67Z", "#f7854c");
  for (const x of [30, 45, 80, 94]) {
    ctx.fillStyle = "#ffe58b";
    ctx.fillRect(x, -35, 7, 11);
  }
  ctx.restore();
  ctx.scale(Math.min(1.3, width / 1300), portrait ? 2 : 1);
  stroke("M-158 43L-130 19-90 14-66 1-28 1", "#592945", 2);
  stroke("M-130 32V15M-90 26V9M-66 17V-4M-42 14V-4", "#562847", 3);
  cut("M-285 157L-245 138-231 111-212 98-204 63-166 52-153 36-112 29-101 22-82 21-66 12-45 12-37 0-22-6 28-6 56-12 104-9 141-30 187-31 215-60 247-63 276-75 670-100V178L175 176 145 171 78 175 31 164-76 169-102 158Z",
    wash(-47, 175, "#8f3552", "#492650", "#27204a"), 14);
  cut("M-242 141L-230 112-211 99-203 65-166 53-152 37-112 30-102 23-81 22-67 13-145 52-187 73-206 126Z", "#db6955");
  cut("M-204 119L-181 73-152 61-157 106-173 117-174 145-228 154Z", "#a34556", 5);
  cut("M-106 142L-138 155-111 100-121 74-82 35-77 56-90 80-88 118Z", "#663258");
  cut("M-55 107L-77 148-35 133-21 61 47 30-13 45Z", "#382351");
  cut("M-107 23L-41 9-37 0-22-6 28-6 56-12 104-9 141-30 187-31 131-17 108 1 43-1 16 8-32 10Z", "#f68a54");
  cut("M-345 158L-339 150-315 144-299 149-292 158ZM-208 165L-179 130-156 122-140 150-89 153-78 167ZM-131 174L-100 165-71 141-36 148-16 174Z", "#281e43", 3);
  cut("M-259 165L-171 161-237 168ZM-370 161L-307 158-281 161ZM-180 175L-61 170-18 176Z", "#ffaf82");
}

function sail(ctx: CanvasRenderingContext2D) {
  const { cut, stroke } = paper(ctx);
  cut("M-53 0L42 1 31 7-25 7-43 5Z", "#ffdf9a");
  cut("M-39-11L34-9 27-1H-30Z", "#372047", 4);
  stroke("M0-8V-93", "#663046", 2);
  cut("M-3-88Q-21-38-44-17L-3-15Z", "#ffe4af", 4);
  cut("M-3-87L-3-15-18-22Z", "#ef996e");
  cut("M4-76L38-19 4-16Z", "#cc4a42", 4);
  cut("M4-76L12-25 4-16ZM0-91L18-87 0-83Z", "#ffb772");
  cut("M-23 6H21L8 9H-10ZM-12 12H23L3 15ZM-25 19L-5 17 10 19-15 22ZM-9 27L6 25 15 27Z", "#53245480");
}

function shore(ctx: CanvasRenderingContext2D, width: number) {
  const { cut, wash, stroke } = paper(ctx);
  const rng = random(955);
  const leaf = new Path2D("M0 0Q6-42 55-55Q46-13 0 0");
  const fold = new Path2D("M0 0L55-55Q46-13 0 0");
  for (const left of [false, true]) {
    ctx.save();
    ctx.translate(left ? 0 : width, left ? 1020 : 907);
    const size = Math.min(1, width / 950);
    ctx.scale(left ? size : -size, size);
    cut("M-200-252L65-196 123-198 164-171 218-152 237-107 331-82 364-58 414-52 505 34 680 64V300H-200Z",
      wash(-218, 48, "#432450", "#171532"), 17);
    cut("M-100-230L65-196 123-198 164-171 218-152 237-107 207-142 152-159 122-184 23-181Z", "#a34957");
    cut("M-150-202L66-157 102-122 169-131 215-80 281-78 326-44 398-26 520 126V420H-150Z", "#19142f", 10);
    // Hand-cut sprays of leaves at the nearest edge.
    for (let i = 0; i < 17; i++) {
      ctx.save();
      const depth = i / 17;
      ctx.translate(rng() * 235, -91 + depth * 160);
      ctx.rotate(rng() * 1.65 - 0.58);
      const scale = 0.42 + rng() * 0.84;
      ctx.scale(scale, scale);
      const stock = i < 6 ? "#512148" : i < 12 ? "#261638" : "#110f25";
      stroke("M0 0Q-28-126 14-231", stock, 4);
      for (let j = 0; j < 11; j++) {
        const t = (j + 1) / 12;
        ctx.save();
        ctx.translate(-56 * t + 70 * t * t, -252 * t + 21 * t * t);
        ctx.rotate(t * 0.6 - 0.38);
        const scale = 1.3 - t * 0.85;
        ctx.scale((j % 2 ? -1 : 1) * scale, scale);
        cut(leaf, stock);
        cut(fold, "#0003263d");
        ctx.restore();
      }
      ctx.restore();
    }
    // Tiny highlights on the tops of the nearest leaves.
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.translate(74 + rng() * 212, -60 + rng() * 55);
      ctx.rotate(rng() * 1.4 - 0.4);
      const size = 0.4 + rng() * 0.8;
      ctx.scale(size, size);
      stroke("M0 0Q14-103 0-138", "#26153b", 3);
      cut("M0-136Q-4-156 10-162Q13-147 0-136M0-136Q-20-145-12-159Q-4-154 0-136Z", "#cd5c56");
      cut("M0-136Q-6-160 0-170Q8-153 0-136Z", "#ffaa5e");
      ctx.restore();
    }
    ctx.restore();
  }
}

export function drawCoast(ctx: CanvasRenderingContext2D, width: number, height: number, layer: Layer) {
  const w = 1000 * width / height;
  const portrait = w < 1000;
  ctx.save();
  ctx.scale(height / 1000, height / 1000);
  if (layer === "far") {
    sea(ctx, w, (portrait ? 0.16 : 0.18) * w);
  } else if (layer === "middle") {
    ctx.save();
    ctx.translate((portrait ? 0.89 : 0.84) * w, portrait ? 356 : 508);
    ctx.save();
    if (portrait) ctx.scale(0.82, 0.82);
    ctx.translate(0, -202);
    beacon(ctx);
    ctx.restore();
    headland(ctx, w, portrait);
    ctx.restore();
    ctx.translate((portrait ? 0.092 : 0.222) * w, 663);
    const boatScale = Math.min(1, w / 1040);
    ctx.scale(boatScale, boatScale);
    sail(ctx);
  } else {
    shore(ctx, w);
  }
  ctx.restore();
}
