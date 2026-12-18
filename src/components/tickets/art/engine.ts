import { gradient } from "@/components/letter/art/tools";
import { noteColor } from "@/domain/palette";

type Brush = CanvasRenderingContext2D;
type Ink = string | CanvasGradient;
const yellow = noteColor("yellow").hex;
const turn = Math.PI * 2;

// The paper silhouettes are reused between coaches and frames.
const cuts = new Map<string, Path2D>();
function cut(c: Brush, ink: Ink, shape: string) {
  let path = cuts.get(shape);
  if (!path) {
    path = new Path2D(shape);
    cuts.set(shape, path);
  }
  c.fillStyle = ink;
  c.fill(path);
}

function steam(c: Brush, distance: number, paper: boolean) {
  // Each discharge drifts away from the stack as it expands. The crests
  // are lit on the upper edge and curl back into the shadow underneath.
  for (let i = 13; i >= 0; i--) {
    const age = (i + distance / 29 - Math.floor(distance / 29)) / 14;
    const wind = Math.sin(i - Math.floor(distance / 29));
    const size = .19 + age * 1.1;
    c.save();
    c.translate(73 - 443 * age ** 1.42, -116 - 137 * Math.sqrt(age) - 14 * wind * age);
    c.scale(size, size);
    c.rotate(.23 + .21 * wind);
    c.globalAlpha *= Math.min(1, age * 18) * (1 - age ** 1.3);
    cut(c, paper ? "#ddd9d2" : "#f8c897", "M30 7Q56-15 27-21C23-44-11-40-18-26C-47-39-55-1-37 5C-45 24-19 31-4 19Q20 36 30 7");
    cut(c, "#fffdf1", "M-45-5Q-48-36-18-26C-8-44 24-39 27-21Q43-20 41-6Q36-20 21-16C14-32-7-32-16-19Q-37-29-45-5");
    cut(c, "#2a182535", "M-37 5Q-24 13-11 7Q13 23 30 7Q20 36-4 19Q-36 35-37 5");
    c.restore();
  }
}

/** Local train coordinates. The wheel tread is tangent to the rail at y = 0. */
export function drawEngine(c: Brush, width: number, t: number, paper: boolean) {
  const scale = Math.min(1.19, .84 + width / 3800);
  const w = width / scale;
  const ink = paper ? "#0e0e0f" : "#100f26";
  const body = paper ? "#282728" : "#292142";
  const paint = paper ? "#383638" : "#982742";
  const metal = paper ? "#85827e" : "#cb784b";
  const brass = paper ? "#d7d4ca" : "#ffbc61";
  const light = paper ? "#fffdf3" : "#ffeb98";
  const glass = gradient(c, -87, -42, paper ? "#bcbab4" : "#fb8d45", light, brass);
  function rect(color: Ink, x: number, y: number, length: number, height: number) {
    c.fillStyle = color;
    c.fillRect(x, y, length, height);
  }
  function dot(color: string, x: number, y: number, r: number) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, turn);
    c.fill();
  }
  function wheel(x: number, radius: number, travel: number) {
    c.save();
    c.translate(x, -radius);
    c.rotate(travel / radius);
    c.scale(radius / 20, radius / 20);
    dot(ink, 0, 0, 20);
    dot(metal, 0, 0, 18.5);
    dot(ink, 0, 0, 16.3);
    for (let i = 0; i < 6; i++) {
      rect(metal, -1.15, -16.5, 2.3, 33);
      c.rotate(turn / 12);
    }
    dot(ink, 0, 0, 5);
    dot(brass, 0, 0, 2.8);
    c.restore();
  }

  function coach(travel: number) {
    rect(ink, -6, -23, 218, 9);
    for (const x of [19, 47, 153, 181]) wheel(x, 12, travel);
    cut(c, ink, "M-6-76Q-6-85 10-85H190Q206-85 206-76V-72H200V-20H0V-72H-6Z");
    cut(c, metal, "M-6-76Q-6-85 10-85H190Q201-85 204-80H8Z");
    rect(body, 3, -73, 194, 50);
    rect(paint, 3, -40, 194, 15);
    for (const y of [-73, -40, -26]) rect(brass, 3, y, 194, 1.5);
    for (let i = 0; i < 9; i++) {
      c.save();
      c.translate(8 + i * 21, 0);
      rect(ink, -2, -69, 19, 26);
      rect(glass, 0, -67, 15, 22);
      if (i % 3 === 1) cut(c, ink, "M0-67H8L2-49 5-45H0ZM15-67H11L15-51Z");
      if (i === 2 || i === 6) {
        dot(body, 9, -53, 3.8);
        cut(c, body, "M2-45Q6-54 15-48V-45Z");
      }
      rect(body, 0, -62, 15, 1.6);
      c.restore();
    }
  }

  function engine(x: number) {
    steam(c, x, paper);
    // Coal tender and cast underframe.
    cut(c, ink, "M-248-15V-49L-235-51-226-58-218-56-210-61-192-57-181-62-164-54-150-52V-26H-116V-15Z");
    rect(ink, -254, -23, 10, 7);
    rect(body, -245, -48, 91, 26);
    rect(metal, -249, -51, 99, 3);
    for (let i = -239; i < -151; i += 17) rect(ink, i, -47, 3, 24);
    wheel(-226, 13, x);
    wheel(-169, 13, x);
    cut(c, ink, "M-126-38H114V-19L136-3H99L90-16H-126Z");
    cut(c, metal, "M109-22L135-4H130L107-18ZM105-17L124-4H119Z");
    rect(paint, -127, -35, 241, 6);
    rect(brass, -126, -36, 240, 1.6);
    // Boiler, bands and a long copper handrail.
    rect(gradient(c, -80, -37, metal, body, ink), -74, -80, 175, 43);
    for (const i of [-52, -6, 40, 88]) {
      rect(ink, i, -81, 6, 43);
      rect(metal, i, -81, 2, 36);
    }
    cut(c, ink, "M-42-78V-91Q-32-104-22-91V-78ZM12-78V-84Q12-98 31-91L35-78ZM65-79V-92L55-106V-114H91V-106L81-92V-79Z");
    cut(c, metal, "M-40-88Q-37-96-31-94L-34-91V-81H-40ZM62-106H74L71-95Z");
    rect(brass, 54, -114, 38, 3);
    rect(brass, 62, -91, 22, 3);
    rect(brass, -67, -63, 163, 2);
    for (let i = -60; i <= 88; i += 16) dot(metal, i, -49, 1.45);
    // The cab has a paper patch tucked below its arched windows.
    cut(c, ink, "M-133-92V-102Q-91-111-57-100V-94H-66V-36H-125V-92Z");
    cut(c, brass, "M-133-102Q-91-111-57-100Q-81-105-133-99Z");
    rect(paint, -121, -95, 51, 55);
    cut(c, glass, "M-117-61V-84Q-107-98-97-84V-61ZM-92-61V-84Q-83-98-74-84V-61Z");
    rect(body, -117, -81, 43, 2);
    cut(c, ink, "M-118-60Q-116-69-108-69L-107-76H-99L-101-69Q-96-68-96-60Z");
    rect(brass, -124, -59, 55, 2);
    cut(c, yellow, "M-107-57L-84-59-82-44-88-38-105-37Z");
    cut(c, "#fffde6", "M-88-38L-89-44-82-44Z");
    // All three drivers share one crank phase. The main rod keeps a
    // fixed length as the crosshead slides horizontally into its cylinder.
    for (const i of [60, 85]) wheel(i, 11, x);
    for (const i of [-86, -43, 0]) wheel(i, 20, x);
    const dx = 10 * Math.cos(x / 20), dy = 10 * Math.sin(x / 20);
    const piston = dx + Math.sqrt(43 * 43 - dy * dy);
    rect(brass, dx - 86, dy - 22, 86, 4);
    c.beginPath();
    c.moveTo(dx, dy - 20);
    c.lineTo(piston, -20);
    c.lineTo(56, -20);
    c.lineWidth = 4;
    c.strokeStyle = metal;
    c.stroke();
    for (const i of [-86, -43, 0]) dot(light, i + dx, dy - 20, 3);
    rect(body, 51, -29, 17, 15);
    rect(brass, 51, -29, 3, 15);
    // A soft cone and the hot point of the lamp.
    rect(ink, 97, -76, 11, 34);
    const beam = c.createLinearGradient(104, 0, 309, 0);
    beam.addColorStop(0, light + "ec");
    beam.addColorStop(1, light + "00");
    cut(c, beam, "M105-65L310-105V-2L105-55Z");
    const glow = c.createRadialGradient(108, -60, 4, 108, -60, 35);
    glow.addColorStop(0, light);
    glow.addColorStop(1, light + "00");
    rect(glow, 73, -95, 70, 70);
    dot("#ffffff", 108, -60, 6.5);
  }

  // The next service approaches while the tail of the last one recedes.
  // Position determines every moving part, so a replay joins without a cut.
  const length = w + 890;
  const lead = .58 * w + (t % 1 - .5) * length;
  c.save();
  c.scale(scale, scale);
  for (const x of [lead - length, lead, lead + length]) {
    if (x + 310 < 0 || x - 682 > w) continue;
    c.save();
    c.translate(x, 0);
    if (x - 468 < w) {
      c.translate(-462, 0);
      coach(x);
      c.translate(-214, 0);
      coach(x);
      c.translate(676, 0);
    }
    if (x - 430 < w) engine(x);
    c.restore();
  }
  c.restore();
}
