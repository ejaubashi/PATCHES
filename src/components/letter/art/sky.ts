import type { Letter } from "@/domain/letter";
import { gradient, random } from "./tools";

const skies = {
  city: ["#111735", "#33316a", "#99547b", "#f59073", "#ffcb81"],
  coast: ["#271b43", "#793e68", "#d56471", "#ff905a", "#ffdc8c"],
  forest: ["#041936", "#07505e", "#408985", "#8cb998", "#fff1bd"],
};

export function drawSky(c: CanvasRenderingContext2D, w: number, h: number, world: Letter["world"]) {
  const rand = random(923);
  const mobile = w < h;
  const x = w * (mobile ? 0.16 : 0.18);
  const y = h * (mobile ? 0.21 : 0.33);
  const r = Math.min(w * 0.075, h * 0.098);
  const colors = skies[world];
  c.fillStyle = gradient(c, 0, h * 0.61, ...colors);
  c.fillRect(0, 0, w, h);
  const halo = c.createRadialGradient(x, y, r * 0.85, x, y, r * 4.5);
  halo.addColorStop(0, "#ffcb84a8");
  halo.addColorStop(0.28, "#ffc87849");
  halo.addColorStop(1, "#ffc87800");
  c.fillStyle = halo;
  c.fillRect(0, 0, w, h);
  // A sparse scatter of pinholes and four-point cutouts.
  for (let i = 0; i < w * h / 1700; i++) {
    const sx = rand() * w;
    const sy = rand() * h * 0.48;
    const size = rand() ** 3;
    c.fillStyle = `rgba(255,244,197,${(rand() * 0.7 + 0.3) * (1 - 2 * sy / h)})`;
    c.beginPath();
    c.arc(sx, sy, 0.35 + size * 0.95, 0, 2 * Math.PI);
    c.fill();
    if (size > 0.92) {
      c.fillRect(sx - 3.5, sy - 0.4, 7, 0.8);
      c.fillRect(sx - 0.4, sy - 5, 0.8, 10);
    }
  }
  c.save();
  c.fillStyle = gradient(c, y - r, y + r, "#ffffdf", "#ffedb2", "#ffbd72");
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.shadowBlur = 17;
  c.shadowColor = "#ffda8c";
  c.fill();
  c.clip();
  c.shadowBlur = 0;
  if (world !== "coast") {
    for (let i = 0; i < 32; i++) {
      c.fillStyle = "rgba(201,107,55,0.07)";
      c.beginPath();
      c.arc(x + (rand() * 2 - 1) * r, y + (rand() * 2 - 1) * r, rand() ** 2 * 0.25 * r, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();

  // Thin torn silk-paper clouds with a light-catching edge.
  function cloud(cx: number, cy: number, width: number, height: number) {
    c.save();
    c.translate(cx, cy);
    c.scale(width / 300, height / 50);
    c.beginPath();
    c.moveTo(-150, 2);
    c.bezierCurveTo(-88, -3, -120, -12, -79, -8);
    c.bezierCurveTo(-50, -9, -60, -32, -19, -25);
    c.bezierCurveTo(8, -51, 37, -40, 58, -22);
    c.bezierCurveTo(86, -23, 91, -15, 98, -10);
    c.bezierCurveTo(118, -14, 111, -6, 150, -3);
    c.quadraticCurveTo(50, 5, -150, 2);
    c.fillStyle = gradient(c, -40, 3, colors[2] + "b8", colors[1] + "68");
    c.fill();
    c.strokeStyle = "#ffdb9c77";
    c.lineWidth = 0.85;
    c.stroke();
    c.restore();
  }
  for (let i = 0; i < 17; i++) {
    cloud(rand() * w, h * (0.32 + rand() * 0.27), w * (0.12 + rand() * 0.3), h * (0.009 + rand() * 0.055));
  }
  cloud(x - r * 1.5, y + r * 0.74, r * 4, r * 0.42);
  cloud(x + r * 1.25, y + r * 0.89, r * 2.9, r * 0.19);

  const scale = Math.min(w / 1050, 1.3);
  c.strokeStyle = colors[0];
  for (let i = 0; i < 5; i++) {
    c.save();
    c.translate(x + r * (0.6 + rand() * 1.5), y - r * (0.13 + rand() * 0.75));
    c.rotate(rand() - 0.5);
    c.scale(scale, scale * rand() + 0.3);
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-8, -3);
    c.quadraticCurveTo(-3, -4, 0, 0);
    c.quadraticCurveTo(3, -5, 7, -5);
    c.stroke();
    c.restore();
  }
}
