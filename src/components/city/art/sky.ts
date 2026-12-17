import { createRng, fbm } from "@/domain/random";
import { gradient, polygon } from "@/components/letter/art/tools";

/** Fixed sky and a distant city, behind the horizontally scrolling waterfront. */
export function drawHorizon(c: CanvasRenderingContext2D, width: number, paper: boolean) {
  const rand = createRng(337);
  const mobile = width < 870;
  c.fillStyle = paper ? gradient(c, 0, 460, "#0b0b0b", "#141414", "#252525", "#464646", "#acacac") :
    gradient(c, 0, 495, "#090f2e", "#1a275a", "#504782", "#bc6483", "#ffae6c");
  c.fillRect(0, 0, width, 610);

  function disc(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function halo(x: number, y: number, r: number, color: string) {
    const light = c.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + "00");
    c.fillStyle = light;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // The waterfront rises above its normal position on landscape phones.
  const short = paper && window.matchMedia("(max-height: 567px) and (orientation: landscape)").matches;
  const moonX = width * (short ? .25 : mobile ? .097 : .16);
  const moonY = short ? 145 : mobile ? 242 : 243;
  const radius = short ? 49 : mobile ? Math.min(37, width * .065) : 62;
  halo(moonX, moonY, 348, paper ? "#ffffff13" : "#ff928342");
  if (!paper) halo(width * .86, 344, 373, "#e9678533");
  for (let i = 0; i < width * .54; i++) {
    const x = rand() * width, y = rand() ** 1.25 * 424;
    const r = .3 + rand() ** 6 * 1.6;
    c.globalAlpha = (.18 + .82 * rand()) * (1 - y / 570);
    disc(x, y, r, paper ? "#ffffff" : "#fff3c7");
    if (r > 1.69) {
      halo(x, y, 12, paper ? "#ffffff70" : "#ffd6956b");
      polygon(c, paper ? "#ffffff" : "#fff6cf", x, y-7, x+1, y-1, x+5, y, x+1, y+1, x, y+7, x-1, y+1, x-5, y, x-1, y-1);
    }
  }
  c.globalAlpha = 1;

  // A thin veil of differently inked horizontal ribbons behind the skyline.
  for (let i = 0; i < 32; i++) {
    const x = rand() * width, y = 290 + rand() * 168, length = 80 + rand() * 380;
    c.lineWidth = rand() * 2 + .4;
    c.strokeStyle = paper ? "#ffffff26" : i % 2 ? "#ffc39357" : "#462e6452";
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + length * .5, y + rand() * 4, x + length, y - rand() * 6);
    c.stroke();
  }
  halo(moonX, moonY, radius * 2.8, paper ? "#ffffff41" : "#ffbc7a6e");
  c.save();
  c.translate(moonX, moonY);
  c.scale(radius / 60, radius / 60);
  c.rotate(-.43);
  const crescent = new Path2D("M10 -59 A60 60 0 1 0 51 31 A53 53 0 0 1 10 -59Z");
  if (paper) {
    // Radial cuts in the backing sheet glint around the crescent.
    c.save();
    const count = mobile ? 48 : 84;
    c.lineWidth = mobile ? 1.5 : .9;
    c.strokeStyle = "#ffffff85";
    c.beginPath();
    for (let i = 0; i < count; i++) {
      c.rotate(2 * Math.PI / count);
      c.moveTo(65, 0);
      c.lineTo(i % 4 === 0 ? 80 : 71, 0);
    }
    c.stroke();
    c.restore();
    c.save();
    c.translate(5, 6);
    c.fillStyle = "#0a0a0a92";
    c.shadowBlur = 8;
    c.shadowColor = "#00000086";
    c.fill(crescent);
    c.restore();
    c.strokeStyle = "#ffffff";
    c.lineWidth = 2.8;
    c.stroke(crescent);
  } else {
    c.shadowBlur = 30;
    c.shadowColor = "#ffcc7b";
  }
  c.fillStyle = paper ? gradient(c, -60, 60, "#ffffff", "#f7f7f7", "#d4d4d4") : gradient(c, -60, 60, "#fff7c0", "#fff4b7", "#ffbd69");
  c.fill(crescent);
  c.shadowBlur = 0;
  c.clip(crescent);
  for (let i = 0; i < 54; i++) disc(rand() * 120 - 60, rand() * 120 - 60, rand() * 5, paper ? "#3d3d3d12" : "#dc874626");
  c.restore();

  if (paper) tornClouds(c, width);
  else for (let i = 0; i < width / 78; i++) {
    const x = rand() * width, y = 334 + rand() * 110;
    c.save();
    c.translate(x, y);
    c.scale(.72 + rand() * .85, .3 + rand() * .6);
    const cloud = new Path2D("M-154 0Q-88 -10 -78 -10Q-39 -38 -28 -30Q-3 -84 32 -39Q62 -39 78 -15Q104 -15 135 -4Q61 8 -154 0Z");
    c.fillStyle = gradient(c, -57, 0, "#65417085", "#a24a6580");
    c.fill(cloud);
    c.strokeStyle = "#ffb5904f";
    c.stroke(cloud);
    c.restore();
  }

  for (let i = 0; i < 7; i++) {
    c.save();
    c.translate(width * .8 + rand() * width * .15, (mobile ? 280 : 220) + rand() * 72);
    c.scale(.4 + rand() * .9, .4 + rand() * .8);
    c.rotate(rand() - .5);
    c.fillStyle = paper ? "#090909" : "#272042";
    c.fill(new Path2D("M-16 -5Q-4 -5 0 1Q7 -6 16 -5Q5 -3 0 5Q-5 -3 -16 -5"));
    c.restore();
  }

  for (let i = 0; i < 3; i++) {
    const tone = (paper ? ["#777777", "#454545", "#171717"] : ["#9b4865", "#6a3b61", "#392951"])[i];
    for (let x = -30; x < width;) {
      const w = 12 + rand() * (20 + i * 18);
      const y = 407 + 38 * i + 30 * Math.sin(x / 135) + rand() * 53;
      c.globalAlpha = .68 + i * .12;
      c.fillStyle = tone;
      c.fillRect(x, y, w + 1, 620 - y);
      c.fillRect(x + w * .6, y - w * .35, w * .2, w * .6);
      if (rand() > .83) {
        c.fillRect(x + w * .4, y - w, w * .35, w + 1);
        polygon(c, tone, x + w * .31, y - w, x + w * .59, y - 2 * w, x + w * .85, y - w);
      } else polygon(c, tone, x, y, x + w * .5, y - w * .38, x + w, y);
      c.fillStyle = paper ? "#ffffff" : "#ffb872";
      for (let k = 0; k < 12; k++) {
        if (rand() < .38) c.fillRect(x + 2 + k % 3 * w / 3, y + 6 + Math.floor(k / 3) * 11, 3.2, 5);
      }
      x += w;
    }
  }
  c.globalAlpha = 1;
}

/** Three sheets of torn card run behind the roofs. Each tear exposes a pale fibre edge. */
function tornClouds(c: CanvasRenderingContext2D, width: number) {
  c.save();
  const rand = createRng(368);
  for (let layer = 0; layer < 3; layer++) {
    const bank = new Path2D();
    bank.moveTo(-2, 610);
    for (let x = -2; x < width + 3; x += 1.6) {
      const ridge = fbm(x / 190, layer, 352, 6);
      const y = 284 + layer * 50 + ridge * 84 + 6 * rand() - 3;
      bank.lineTo(x, y);
    }
    bank.lineTo(width + 2, 610);
    bank.closePath();
    c.save();
    c.translate(0, -2);
    c.fillStyle = ["#828282", "#d2d2d2", "#ffffff"][layer];
    c.shadowColor = "#00000080";
    c.shadowOffsetY = -4;
    c.shadowBlur = 13;
    c.fill(bank);
    c.restore();
    c.fillStyle = ["#686868", "#ababab", "#dedede"][layer];
    c.fill(bank);
    c.save();
    c.clip(bank);
    c.strokeStyle = "#11111144";
    c.lineWidth = .75;
    c.beginPath();
    for (let x = -95; x < width; x += 3) {
      const y = 400 + layer * 50 + 10 * rand();
      c.moveTo(x, y);
      c.lineTo(x + 95, y - 135);
    }
    c.stroke();
    c.restore();
  }
  c.restore();
}
