import { createRng } from "@/domain/random";
import { ink } from "./paper";

// Each facade gets its own joinery, gilt lettering and window dressing.
const SHOPS = [
  ["Records", "#242139", "#9d5064", "#cf7856"],
  ["Florist", "#11313a", "#497068", "#b98165"],
  ["Cinema", "#30182e", "#ae4450", "#b04e44"],
  ["Bakery", "#38202c", "#b9664b", "#dd9250"],
  ["Books", "#181e37", "#545378", "#b07150"],
  ["Café", "#37192f", "#a0464a", "#d78850"],
  ["Photo", "#152739", "#376369", "#976075"],
  ["Atelier", "#2c213d", "#8e5e70", "#c18166"],
  ["Hotel", "#27162b", "#85304a", "#b56646"],
] as const;

type Shop = typeof SHOPS[number][0];
type Ink = string | CanvasGradient;
const NIGHT = "#100f26";
const BRASS = "#ca8955";

export function drawShops(c: CanvasRenderingContext2D, paper: boolean) {
  const rand = createRng(113);
  const rect = (fill: Ink, x: number, y: number, w: number, h: number) => {
    c.fillStyle = paper && typeof fill === "string" ? ink(fill) : fill;
    c.fillRect(x, y, w, h);
  };
  const oval = (fill: Ink, x: number, y: number, w: number, h = w) => {
    c.fillStyle = paper && typeof fill === "string" ? ink(fill) : fill;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fill();
  };
  const cut = (fill: Ink, d: string) => {
    c.fillStyle = paper && typeof fill === "string" ? ink(fill) : fill;
    c.fill(new Path2D(d));
  };
  const line = (stroke: string, d: string, width = 1) => {
    c.lineWidth = width;
    c.strokeStyle = paper ? ink(stroke) : stroke;
    c.stroke(new Path2D(d));
  };
  const lamp = (x: number, y: number, radius: number, color = "#ffa23f99") => {
    const light = c.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, paper ? "#ffffffb0" : color);
    light.addColorStop(1, paper ? "#ffffff00" : "#ff934000");
    rect(light, x - radius, y - radius, 2 * radius, 2 * radius);
  };

  function planter(x: number, y: number, scale: number, blooms = false) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    cut("#552537", "M-6-10H6L4 0H-4Z");
    rect("#954837", -7, -11, 14, 2);
    for (let i = 0; i < 13; i++) {
      const px = rand() * 18 - 9;
      const py = -13 - rand() * 11;
      line(i % 2 ? "#253343" : "#25464b", "M0-10L" + px + " " + py, 1.6);
      oval(i % 2 ? "#15313a" : "#28504b", px, py, 3.2, 4);
      if (blooms) oval(i % 3 ? "#d06156" : "#e8a84e", px, py - 1, 1.8);
    }
    c.restore();
  }

  // Local coordinates are relative to the centre of each display's sill.
  function display(shop: Shop, side: number) {
    if (shop === "Florist") {
      for (let i = -1; i <= 1; i++) planter(i * 19, 0, 0.6 + rand() * 0.45, true);
    } else if (shop === "Atelier") {
      rect(NIGHT, -0.75, -24, 1.5, 24);
      cut(side < 0 ? "#472c47" : "#82403d", "M-1-26L-6-24 -3-17 -11-4Q-4-1 10-4L3-17 6-24 1-26Z");
      rect(BRASS, -3, -18, 6, 1.4);
      oval(NIGHT, 0, -26, 1.6);
    } else if (shop === "Photo" && side === -1) {
      line(NIGHT, "M-9 0L0 -16 9 0M0 0V-16", 1.8);
      rect(NIGHT, -12, -26, 24, 13);
      rect(NIGHT, -4, -28, 8, 3);
      rect(BRASS, -12, -25, 24, 2);
      oval(BRASS, 0, -19, 6);
      oval(NIGHT, 0, -19, 4.5);
      oval("#eab07a", -1, -21, 1);
    } else if (shop === "Records" || shop === "Photo" || shop === "Cinema") {
      for (let i = -1; i <= 1; i++) {
        const x = i * 19;
        const top = shop === "Records" ? -18 + rand() * 5 : -26;
        rect(side * i === 1 ? "#ae5950" : "#302034", x - 8, top, 16, -top);
        if (shop === "Records") {
          oval(NIGHT, x, top + 6, 6);
          oval(BRASS, x, top + 6, 2);
        } else {
          rect("#deb36e", x - 6, top + 2, 12, 16);
          oval("#a65152", x - 2, top + 8, 3);
          cut("#433452", `M${x - 6} -8 l8 -10 4 5 v5Z`);
          rect("#deb36e", x - 5, -5, 10, 1);
        }
      }
    } else if (shop === "Bakery" || shop === "Books") {
      for (let y = -2; y > -25; y -= 10) {
        rect("#3f232e", -29, y, 58, 2);
        if (shop === "Books") {
          for (let x = -28; x < 27; x += 3) {
            const color = ["#552c3a", "#283247", "#814434", "#2f484b"][Math.floor(rand() * 4)];
            rect(color, x, y, 2.8, -4 - rand() * 4);
            rect("#ecad64", x, y - 2, 2, 0.7);
          }
        } else {
          for (let x = -22; x < 25; x += 11) {
            oval("#a54c30", x, y - 2, 5, 3);
            oval("#ffd16f", x - 1, y - 3, 3.6, 1.6);
          }
        }
      }
    } else {
      cut("#572033", "M-29-35 Q-25-20 -19-17 L-26 0 H-29Z M29-35 Q25-20 19-17 L26 0 H29Z");
      if (shop === "Café") {
        for (const x of [-10, 10]) {
          rect(NIGHT, x, -11, 1, 11);
          rect(NIGHT, x - 7, -10, 15, 2);
          oval("#ffcd75", x, -13, 1.4, 2.5);
        }
      } else if (side > 0) {
        planter(0, 0, 1);
      } else {
        for (const [x, y] of [[-13, -9], [-9, -18]]) {
          rect(NIGHT, x + 7, y - 2, 8, 3);
          rect("#693039", x, y, 22, 9);
          rect(BRASS, x + 3, y, 1, 9);
          rect(BRASS, x + 18, y, 1, 9);
        }
      }
    }
  }

  function shopfront([name, paint, trim, tint]: typeof SHOPS[number]) {
    const awning = name === "Café" || name === "Bakery" || name === "Florist";
    rect(paint, 0, 0, 200, 75);
    for (const x of [3, 75, 120, 192]) {
      rect(NIGHT, x, 17, 7, 57);
      rect(trim, x, 17, 2, 56);
      rect(trim, x - 1, 68, 9, 2);
    }
    const glass = c.createLinearGradient(0, 22, 0, 65);
    glass.addColorStop(0, paper ? "#323232" : "#43223c");
    glass.addColorStop(0.64, paper ? "#dddddd" : tint);
    glass.addColorStop(1, paper ? "#535353" : "#653640");
    for (const side of [-1, 1]) {
      const x = 100 + side * 57;
      rect(NIGHT, x - 32, 19, 64, 46);
      rect(glass, x - 29, 21, 58, 41);
      rect(NIGHT, x, 21, 1, 10);
      lamp(x, 35, 29);
      oval("#ffd47f", x, 32, 3.5, 2);
      c.save();
      c.translate(x, 62);
      display(name, side);
      c.restore();
      for (const u of [-19, 15]) {
        rect("#fff4d11c", x + u, 22, 4, 38);
        rect(NIGHT, x + u + 4, 21, 1.6, 42);
      }
      rect(NIGHT, x - 29, 28, 58, 2);
      rect(trim, x - 32, 64, 64, 2);
    }
    rect(NIGHT, 84, 19, 34, 56);
    rect(glass, 87, 22, 28, 39);
    rect(trim, 87, 62, 28, 9);
    rect(paint, 89, 63, 24, 7);
    rect(NIGHT, 100, 21, 2, 52);
    rect(NIGHT, 87, 33, 28, 2);
    rect(BRASS, 102, 47, 1, 8);
    rect("#86645f", 82, 73, 37, 2);

    const marquee = name === "Cinema";
    rect(NIGHT, 0, 0, 200, 19);
    rect(trim, 5, 1, 190, 16);
    rect(marquee ? "#a33344" : paint, 7, 2, 186, 14);
    c.fillStyle = paper ? "#fafafa" : "#ffcc8a";
    c.font = awning ? "italic bold 14px Georgia, serif" : "bold 11px Georgia, serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(awning ? name : name.toUpperCase().split("").join(" "), 100, 10);
    for (let i = 0; i < 2; i++) {
      if (marquee) {
        for (let n = 0; n < 30; n++) oval("#ffd27b", 13 + n * 6, 2 + i * 14, 1);
      } else {
        const x = 49 + i * 102;
        rect(BRASS, x - 7, 9, 14, 0.8);
        oval(BRASS, x, 9, 1.6);
      }
    }
    if (awning) {
      cut("#130e2366", "M8 23H193V39L8 30Z");
      for (let i = 0; i < 20; i++) {
        const x = 10 + i * 9;
        const color = i % 2 ? "#c89874" : trim;
        rect(color, x, 18, 9, 9);
        oval(color, x + 4.5, 27, 4.5, 3);
      }
      rect("#30173038", 10, 25, 180, 2);
    }
  }

  function lantern(x: number) {
    c.save();
    c.translate(x, 831);
    oval("#0a0a206e", 0, 0, 14, 1.5);
    rect(NIGHT, -1.5, -53, 3, 53);
    rect(NIGHT, -3, -10, 6, 10);
    rect(NIGHT, -5, -3, 10, 3);
    cut(NIGHT, "M-4-50 -7-64 0-71 7-64 4-50Z");
    cut("#ffcf72", "M-3-52 -5-63 5-63 3-52Z");
    rect("#784432", 0, -64, 1, 13);
    oval(NIGHT, 0, -71, 1.5);
    lamp(0, -58, 23, "#ffb949bc");
    c.restore();
  }

  function bike(x: number) {
    c.save();
    c.translate(x, 833);
    for (const cx of [-12, 12]) {
      c.beginPath();
      c.arc(cx, -8, 8, 0, Math.PI * 2);
      c.strokeStyle = paper ? ink(NIGHT) : NIGHT;
      c.lineWidth = 1.7;
      c.stroke();
    }
    line(NIGHT, "M-12-8L-5-17 -1-8H-12M-1-8L8-18 -5-17 -7-21M-10-21H-4M12-8L6-23H11", 1.8);
    c.restore();
  }

  c.save();
  c.beginPath();
  c.rect(0, 744, 1800, 106);
  c.clip();
  rect("#3e344a", 0, 819, 1800, 31);
  SHOPS.forEach((shop, i) => {
    const left = i * 200;
    c.save();
    c.translate(left, 744);
    shopfront(shop);
    c.restore();
    for (const x of [43, 101, 157]) {
      c.save();
      c.translate(left + x, 819);
      c.scale(1, 0.33);
      lamp(0, 0, 43, "#ff9f3f63");
      c.restore();
    }
    if (i % 3 !== 2) {
      planter(left + 15, 824, 0.88, i === 1);
      planter(left + 179, 826, 1.15, i === 1);
    }
  });
  for (let i = 0; i < 500; i++) {
    rect(i % 3 ? "#140f2638" : "#f7b5783c", rand() * 1800, 819 + rand() * 17, 4 + rand() * 14, 1);
  }
  rect("#1a172d", 0, 836, 1800, 14);
  rect("#84606a", 0, 836, 1800, 2);
  for (let i = 0; i < 90; i++) rect(NIGHT, i * 20, 836, 1, 8);
  for (let x = 32; x < 1800; x += 120) {
    rect(NIGHT, x, 827, 6, 10);
    rect(NIGHT, x - 1, 827, 8, 3);
    rect("#99605c", x - 1, 826, 8, 1);
    if (x + 120 < 1800) line(NIGHT, `M${x} 829 q60 10 120 0`);
  }
  for (const x of [68, 544, 878, 1326, 1658]) bike(x);
  for (let i = 1; i < SHOPS.length; i++) lantern(i * 200);
  c.restore();
}
