import { createRng } from "@/domain/random";
import { gradient, polygon } from "@/components/letter/art/tools";

/** Fixed sky and a distant city, behind the horizontally scrolling waterfront. */
export function drawHorizon(c: CanvasRenderingContext2D, width: number) {
  const rand = createRng(337);
  const mobile = width < 870;
  c.fillStyle = gradient(c, 0, 495, "#090f2e", "#1a275a", "#504782", "#bc6483", "#ffae6c");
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
  const moonX = width * (mobile ? .097 : .16);
  const moonY = mobile ? 242 : 243;
  const radius = mobile ? Math.min(37, width * .065) : 62;
  halo(moonX, moonY, 348, "#ff928342");
  halo(width * .86, 344, 373, "#e9678533");
  for (let i = 0; i < width * .54; i++) {
    const x = rand() * width, y = rand() ** 1.25 * 424;
    const r = .3 + rand() ** 6 * 1.6;
    c.globalAlpha = (.18 + .82 * rand()) * (1 - y / 570);
    disc(x, y, r, "#fff3c7");
    if (r > 1.69) {
      halo(x, y, 12, "#ffd6956b");
      polygon(c, "#fff6cf", x, y-7, x+1, y-1, x+5, y, x+1, y+1, x, y+7, x-1, y+1, x-5, y, x-1, y-1);
    }
  }
  c.globalAlpha = 1;

  // A thin veil of differently inked horizontal ribbons behind the skyline.
  for (let i = 0; i < 32; i++) {
    const x = rand() * width, y = 290 + rand() * 168, length = 80 + rand() * 380;
    c.lineWidth = rand() * 2 + .4;
    c.strokeStyle = i % 2 ? "#ffc39357" : "#462e6452";
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + length * .5, y + rand() * 4, x + length, y - rand() * 6);
    c.stroke();
  }
  halo(moonX, moonY, radius * 2.8, "#ffbc7a6e");
  c.save();
  c.translate(moonX, moonY);
  c.scale(radius / 60, radius / 60);
  c.rotate(-.43);
  const crescent = new Path2D("M10 -59 A60 60 0 1 0 51 31 A53 53 0 0 1 10 -59Z");
  c.shadowBlur = 30;
  c.shadowColor = "#ffcc7b";
  c.fillStyle = gradient(c, -60, 60, "#fff7c0", "#fff4b7", "#ffbd69");
  c.fill(crescent);
  c.shadowBlur = 0;
  c.clip(crescent);
  for (let i = 0; i < 54; i++) disc(rand() * 120 - 60, rand() * 120 - 60, rand() * 5, "#dc874626");
  c.restore();

  for (let i = 0; i < width / 78; i++) {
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
    c.fillStyle = "#272042";
    c.fill(new Path2D("M-16 -5Q-4 -5 0 1Q7 -6 16 -5Q5 -3 0 5Q-5 -3 -16 -5"));
    c.restore();
  }

  for (let i = 0; i < 3; i++) {
    const tone = ["#9b4865", "#6a3b61", "#392951"][i];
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
      c.fillStyle = "#ffb872";
      for (let k = 0; k < 12; k++) {
        if (rand() < .38) c.fillRect(x + 2 + k % 3 * w / 3, y + 6 + Math.floor(k / 3) * 11, 3.2, 5);
      }
      x += w;
    }
  }
  c.globalAlpha = 1;
}
