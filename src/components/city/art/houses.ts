import { TOP_ROWS } from "@/domain/city";
import { createRng } from "@/domain/random";
import { ink } from "./paper";

// Each facade gets its own stock, with a warmer ink on the sun-facing masonry.
const HOUSES = ([
  { color: "#834058", light: "#ed9276", roof: "steps" },
  { color: "#424971", light: "#c89c9e", roof: "mansard" },
  { color: "#aa534b", light: "#ffbe80", roof: "bell" },
  { color: "#336074", light: "#e7a38c", roof: "tank" },
  { color: "#474773", light: "#ffbc80", roof: "clock" },
  { color: "#743253", light: "#eb9277", roof: "peak" },
  { color: "#9e5e52", light: "#ffc87d", roof: "mansard" },
  { color: "#6d507b", light: "#ffb18e", roof: "terrace" },
  { color: "#285164", light: "#e38e6a", roof: "neck" },
] as const).map((house, index) => ({ ...house, top: TOP_ROWS[index] - 42 }));

type House = (typeof HOUSES)[number];
const INK = "#16132d";
const SLATE = "#272344";
const LIT = "#ffcc7c";

/** Windows are added separately. Coordinates here are local to the upper left cornice. */
export function drawHouses(c: CanvasRenderingContext2D, paper: boolean) {
  const rand = createRng(380);
  function rect(x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
    c.fillStyle = paper && typeof color === "string" ? ink(color) : color;
    c.fillRect(x, y, w, h);
  }
  function cut(path: string, color: string | CanvasGradient) {
    c.fillStyle = paper && typeof color === "string" ? ink(color) : color;
    c.fill(new Path2D(path));
  }
  function wire(path: string, color = INK, width = 1.6) {
    c.strokeStyle = paper ? ink(color) : color;
    c.lineWidth = width;
    c.stroke(new Path2D(path));
  }
  function disk(x: number, y: number, r: number, color: string) {
    c.fillStyle = paper && typeof color === "string" ? ink(color) : color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function chimney(x: number, top: number, pots: number) {
    const w = 3 + pots * 9;
    rect(x, top, w, -top, SLATE);
    rect(x, top, w * 0.26, -top, "#743d54");
    rect(x - 2, top, w + 4, 5, INK);
    rect(x - 2, top, w + 4, 1, "#cc6d5f");
    for (let i = 0; i < pots; i++) {
      const px = x + 3 + i * 9;
      rect(px, top - 8, 6, 8, SLATE);
      rect(px, top - 8, 2, 8, "#955267");
      rect(px - 1, top - 10, 8, 3, INK);
    }
  }

  function mansard(round: boolean) {
    chimney(13, -88, 2);
    chimney(145, -77, 3);
    if (round) wire("M64-70V-130M40-121L89-114M48-129V-112M57-128V-111M72-125V-108M82-124V-107");
    cut("M0 0L21-63 174-63 200 0Z", "#343155");
    cut("M0 0L21-63 36-63 18 0Z", "#a05d70");
    cut("M170-63L187 0H200L175-63Z", "#211e3c");
    for (let y = -55; y < 0; y += 6) rect(20, y, 158, 1.5, "#17153388");
    for (let x = 26; x < 179; x += 16) rect(x, -62, 1.5, 62, "#c179815e");
    rect(17, -66, 161, 5, INK);
    rect(17, -67, 161, 1.5, "#d78170");
    for (const x of [38, 100, 162]) {
      c.save();
      c.translate(x, -12);
      cut("M-17 1V-27L0-44 17-28 33 8Z", "#13122b97");
      rect(-16, -29, 32, 29, "#8c6474");
      rect(-16, -29, 3, 29, "#c48677");
      rect(-11, -26, 22, 26, INK);
      rect(-8, -24, 16, 21, (x === 100) === round ? "#494461" : "#726087");
      rect(-1, -24, 2, 21, SLATE);
      rect(-9, -15, 18, 2, SLATE);
      cut(round ? "M-21-26Q0-60 21-26Z" : "M-21-26L0-45 21-26Z", INK);
      wire(round ? "M-21-26Q0-60 21-26" : "M-21-26L0-45 21-26", "#dd8f70", 3);
      rect(-19, -1, 38, 4, "#bd7b72");
      c.restore();
    }
  }

  function dutch({ roof, color, light }: Extract<House, { roof: "steps" | "neck" | "bell" | "peak" }>) {
    chimney(17, -57, 2);
    chimney(154, -45, 1);
    const edge = {
      steps: "M0 0V-10H21V-31H45V-52H67V-74H85V-93H115V-74H133V-52H155V-31H179V-10H200V0",
      bell: "M0 0V-11H28C69-11 60-48 70-68H57Q100-120 143-68H130C140-48 131-11 172-11H200V0",
      peak: "M0 0L100-85 200 0",
      neck: "M0 0V-14H21Q61-14 61-55V-96H53L100-128 147-96H139V-55Q139-14 179-14H200V0",
    } as const;
    const profile = edge[roof];
    cut(profile, color);
    wire(profile, INK, 10);
    wire(profile, light, 4);
    if (roof === "bell" || roof === "neck") {
      for (const side of [-1, 1]) {
        c.save();
        c.translate(100, 0);
        c.scale(side, 1);
        wire("M23-54C23-4 65-6 59-25C55-36 37-29 48-22", light, 3);
        disk(50, -23, 4, INK);
        c.restore();
      }
      rect(53, roof === "bell" ? -71 : -99, 94, 5, light);
      const top = roof === "bell" ? -94 : -128;
      rect(98, top - 21, 4, 24, INK);
      disk(100, top - 13, 5, "#f5aa65");
    }
    if (roof === "neck") {
      rect(82, -76, 36, 58, INK);
      rect(86, -72, 28, 49, "#46466a");
      rect(99, -72, 3, 49, SLATE);
      rect(85, -55, 30, 3, SLATE);
      rect(77, -19, 46, 4, light);
      wire("M101-98L125-92V-68Q125-61 120-65", INK, 3);
      disk(100, -111, 6, light);
    } else {
      disk(100, -37, 20, "#2018339c");
      disk(100, -40, 18, light);
      disk(100, -40, 15, INK);
      disk(100, -40, 11, roof === "bell" ? LIT : "#726087");
      wire("M100-53V-28M87-40H113M91-49L109-31M91-31L109-49", INK, 2);
    }
  }

  function clock() {
    // Verdigris cupola with gilded copper ribs.
    cut("M16-15C59-29 32-103 91-116H109C168-103 141-29 184-15Z", "#243354");
    cut("M16-15C59-29 32-103 91-116C58-92 82-35 42-15Z", "#54607e");
    cut("M109-116C168-103 141-29 184-15H128Q114-24 109-116Z", INK);
    for (const x of [39, 68, 132, 161]) {
      wire(`M100-116C${x}-102 ${(x + 100) / 2}-44 ${x}-15`, "#ad7873", 2);
    }
    rect(96, -154, 8, 40, INK);
    rect(89, -133, 22, 17, "#e5a56e");
    rect(96, -133, 8, 17, "#885066");
    cut("M82-133L100-155 118-133ZM80-113H120L112-119H88Z", INK);
    wire("M100-143V-176M87-164H113", INK, 2);
    disk(100, -161, 5, LIT);
    rect(11, -16, 178, 15, "#9d6365");
    rect(8, -19, 184, 5, INK);
    for (let x = 16; x < 190; x += 9) rect(x, -14, 5, 11, SLATE);
    disk(100, -34, 33, INK);
    disk(100, -34, 29, "#d18462");
    disk(100, -34, 26, SLATE);
    disk(100, -34, 22, paper ? "#ffffff" : "#f5ae69");
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      disk(100 + Math.cos(angle) * 18, -34 + Math.sin(angle) * 18, 1.4, INK);
    }
    wire("M88-42L100-34 109-48", INK, 3);
    disk(100, -34, 2.5, INK);
  }

  function terrace(tank: boolean) {
    chimney(9, -46, 3);
    if (tank) {
      wire("M98 0L105-53 164-12 154-53 92-10M152-46L163 0", INK, 4);
      rect(96, -116, 68, 64, "#61384c");
      rect(96, -116, 17, 64, "#a96052");
      rect(148, -116, 16, 64, SLATE);
      for (let x = 97; x < 164; x += 6) rect(x, -112, 2, 60, "#21192e62");
      for (let y = -108; y < -50; y += 24) rect(94, y, 72, 4, INK);
      cut("M88-112L130-137 172-112Z", INK);
      cut("M88-112L130-137 110-112Z", "#db7956");
      wire("M162-84H178V-12M171-84V-12", INK, 2);
      for (let y = -80; y < -11; y += 8) rect(171, y, 8, 2, INK);
    } else {
      wire("M46-10V-95M35-84L64-91M38-77L62-82M47-64Q108-22 174-70V-10", INK);
      cut("M68-53L81-47 79-31 63-35ZM136-53L151-60 159-38 142-32Z", "#bf716d");
      cut("M103-47L117-48 128-43 124-36 118-39 121-27 102-26 102-38 97-35 94-42Z", "#dea68e");
      rect(0, -30, 200, 3, INK);
      for (let x = 4; x < 200; x += 9) rect(x, -28, 2, 26, INK);
    }
    rect(0, -13, 200, 13, SLATE);
    rect(0, -14, 200, 2, "#f7a16d");
    // A small cat perched on the parapet.
    cut("M57-14Q57-26 66-29L64-38 70-34 76-38 75-28Q84-21 82-14Z", INK);
    wire("M62-16C34-15 47-49 57-37", INK, 3);
    disk(68, -29, 0.9, LIT);
    disk(73, -29, 0.9, LIT);
  }

  function facade({ color, top, light, roof }: House, i: number) {
    const h = 744 - top;
    const stone = roof === "clock" || roof === "mansard" || roof === "terrace";
    const shade = c.createLinearGradient(0, 0, 83, h * 1.25);
    if (paper) {
      // Alternating card stocks catch moonlight along the folded upper edges.
      const tone = ["b6", "5a", "df", "86", "c4", "5d", "ac", "67", "d1"][i];
      shade.addColorStop(0, "#" + tone.repeat(3));
      shade.addColorStop(.67, "#" + tone.repeat(3));
      shade.addColorStop(1, "#393939");
    } else {
      shade.addColorStop(0, color);
      shade.addColorStop(1, "#281f41");
    }
    rect(0, 0, 200, h, shade);

    // Interrupted courses of brick, or dressed stone and bevelled pilasters.
    const bw = stone ? 31 : 17;
    const bh = stone ? 13 : 7;
    for (let y = 0; y + bh < h; y += bh) {
      for (let x = (y / bh) % 2 * bw * 0.5; x < 198; x += bw) {
        const color = rand();
        if (color < 0.42) continue;
        rect(x, y, Math.min(198 - x, bw - 1), bh - 1, color < 0.72 ? "#ffb69017" : "#10133426");
      }
    }
    rect(0, 0, 6, h, "#100d2380");
    rect(6, 0, 2, h, light + "70");
    rect(185, 0, 15, h, "#100c2b54");
    if (stone) {
      for (const x of [7, 66, 128, 187]) {
        rect(x, 0, 7, h, "#21192e66");
        rect(x, 2, 4, h - 2, light + "70");
      }
    } else {
      rect(189, 2, 5, h - 2, INK);
      rect(190, 2, 1, h - 2, "#916376");
      for (let y = 24; y < h; y += 52) rect(187, y, 9, 3, SLATE);
    }

    for (let row = 42; row <= h - 48; row += 78) {
      for (const x of [38, 100, 162]) {
        c.save();
        c.translate(x, row);
        rect(-22, -29, 46, 61, "#190f308f");
        rect(-22, -31, 3, 60, light + (stone ? "ad" : "83"));
        rect(19, -31, 3, 60, "#fff3c42a");
        if (row === 42 || roof === "bell") {
          if (stone) {
            cut("M-26-29L0-39 26-29V-27H-26Z", INK);
            wire("M-26-29L0-39 26-29", light, 2);
          } else {
            cut("M-23-27Q0-45 23-27Z", light + "ad");
            cut("M-4-37H4L2-28H-2Z", light);
          }
        } else {
          rect(-23, -31, 46, 4, light + "67");
        }
        // Juliet balconies sit in the narrow gaps between floors.
        if (stone && row > 42) {
          rect(-25, 28, 50, 9, "#17112cbd");
          for (let bx = -24; bx < 25; bx += 5) rect(bx, 27, 2, 9, light + "88");
          rect(-26, 26, 52, 2, light);
        } else if (rand() > 0.58) {
          rect(-18, 27, 36, 7, "#31182e");
          for (let j = 0; j < 19; j++) {
            disk(rand() * 36 - 18, 28 + rand() * 5, 1.2 + rand() * 2.8, rand() > 0.8 ? "#f38963" : "#243848");
          }
        }
        c.restore();
      }
    }

    if (HOUSES[i - 1]?.top < top) cut("M0 0H44L168 " + h + "H0Z", "#120d2b37");
    if (paper) {
      const fold = c.createLinearGradient(0, 0, 24, 0);
      fold.addColorStop(0, "#000000ae");
      fold.addColorStop(1, "#00000000");
      rect(0, 0, 24, h, fold);
      rect(198, 0, 2, h, "#ffffffd0");
      for (let y = 8; y < h - 10; y += 3) {
        wire(`M0 ${y}l12 -7`, "#00000090", .8);
      }
    }
    rect(0, 0, 200, 8, "#17132d9c");
    rect(0, 0, 200, 2, light);
    for (let x = 4; x < 195; x += 10) rect(x, 2, 5, 4, light + "aa");
    rect(0, h - 10, 200, 10, INK);
    rect(0, h - 10, 200, 2, light);
    rect(0, h - 5, 200, 1, color);
  }

  HOUSES.forEach((house, i) => {
    c.save();
    c.translate(i * 200, house.top);
    c.beginPath();
    c.rect(0, 310 - house.top, 200, 434);
    c.clip();
    switch (house.roof) {
      case "mansard": mansard(i === 6); break;
      case "clock": clock(); break;
      case "tank": case "terrace": terrace(house.roof === "tank"); break;
      default: dutch(house);
    }
    facade(house, i);
    c.restore();
  });

  if (paper) {
    // Stamp the silhouette behind the roofs to expose an edge of white card
    // and separate the scrolling foreground from the fixed skyline.
    c.save();
    const scale = c.canvas.width / 1800;
    const w = c.canvas.width, h = Math.ceil(280 * scale);
    c.resetTransform();
    c.globalCompositeOperation = "destination-over";
    c.shadowColor = "#f2f2f2";
    c.shadowOffsetX = -2 * scale;
    c.shadowOffsetY = -2 * scale;
    c.drawImage(c.canvas, 0, 0, w, h, 0, 0, w, h);
    c.shadowColor = "#000000b3";
    c.shadowOffsetX = 7 * scale;
    c.shadowOffsetY = 6 * scale;
    c.shadowBlur = 7 * scale;
    c.drawImage(c.canvas, 0, 0, w, h, 0, 0, w, h);
    c.restore();
  }
}
