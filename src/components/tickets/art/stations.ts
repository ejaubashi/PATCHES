import type { Station } from "@/domain/tickets";
import { createRng, type Rng } from "@/domain/random";
import { turn, type Press } from "./press";

// Origin at the water's edge. The two sides face one another across the valley.
function clocktower(p: Press) {
  const { c, strip, rule, disc, glow, cut, wash, edge, ink, light, half, night } = p;
  cut("M-12 -89H12L10 -104L0 -179L-11 -105Z", ink);
  cut("M0 -179L3 -107L11 -96H6L4 -90L-6 -90L-1 -99Z", edge);
  rule("M0 -154V-202M-12 -188H12", night, 2);
  disc(0, -180, 5, edge);
  strip(-17,-90,34,32,night);
  for (let i = -1; i < 2; i++) strip(i * 9 - 3, -85, 5, 23, light);
  cut("M-37 -29L-16 -57H17L37 -29V270H-37Z", wash(-60,45,night,ink,half));
  cut("M2 -57L21 -29H36L14 -57Z",edge);
  strip(-37,-28,13,283,ink);
  for (const y of [-94,-60,-34,29,39,113,187]) {
    const w = y < -40 ? 21 : 41;
    strip(-w,y,w * 2,7,night);
    strip(-w,y,w * 2,1.9,edge);
  }
  for (const y of [55,130]) for (const x of [-21,-7,7,21]) {
    strip(x - 4, y, 8, 41, night);
    strip(x - 3, y, 5, 26, light);
  }
  disc(0,0,29,night);
  disc(0,0,25,light);
  glow(0,0,70,light+"7d");
  c.save();
  for (let i = 0; i < 12; i++) {
    strip(-1,-23,2,4,ink);
    c.rotate(turn / 12);
  }
  c.restore();
  rule("M-12 -7L0 0L10 -16",night,3);
  disc(0,0,3,night);
}

function rooftops(p: Press, width: number, rand: Rng) {
  const { c, cut, strip, ink, night, light, half, edge } = p;
  for (const row of [0,1,2]) {
    if (row === 1) {
      c.save();
      c.translate(width * .29, -295);
      clocktower(p);
      c.restore();
    }
    const size = [22,37,62][row];
    const stone = [half,ink,night][row];
    for (let x = -4; x < width * (.94 - row * .13);) {
      const w = size * (.66 + rand() * .52);
      const y = -247 + 142 * x / width + 67 * row - rand() * size;
      strip(x, y, w + 1, -y, stone);
      strip(x, y, w * .3, -y, edge + "63");
      strip(x + w * .67, y - w * .44, w * .12, w * .5, stone);
      c.save();
      c.translate(x,y);
      c.scale(w / 40, w / 40);
      cut("M-2 0L13 -20H22L42 0Z", stone);
      cut("M-2 0L13 -20H20L1 0Z",edge);
      strip(-1,0,42,1.6,edge);
      c.restore();
      const pane = w / 9;
      for (let line = y + pane * 1.5; line < -4; line += pane * 2.8) {
        for (const col of [1,4,7]) {
          strip(x + col * pane,line,pane,pane*1.7,rand() > .53 ? light : night);
          if (row > 0) strip(x + col * pane,line + pane * .6,pane,.95,stone);
        }
      }
      x += w;
    }
  }
}

function lighthouse(p: Press, width: number) {
  const { c, cut, strip, glow, rule, disc, wash, tone, light, half, edge, ink, night } = p;
  c.save();
  c.translate(width * .34, -321);
  const beam = c.createLinearGradient(0, 0, Math.min(350, width * .66), 0);
  beam.addColorStop(0, "#fffadbd9");
  beam.addColorStop(1, "#ffe8a500");
  cut("M0 -6L350 -59V37L0 7Z", beam);
  cut("M-18 25L-41 227H41L18 25Z",wash(25,227,light,edge,light));
  cut("M-23 64H23L28 107H-28ZM-33 150H33L38 192H-38Z",tone("#3c3938","#c13335"));
  cut("M-18 25H19L20 45L-18 33ZM-18 25H-4L-20 227H-41Z", ink + "83");
  cut("M16 25L41 227H36L13 25Z", light);
  for (const y of [45,89,132,174]) {
    strip(0, y, 8, 14, night);
    strip(4, y + 1, 3, 10, light);
  }
  cut("M-32 21H32V27H26L17 39H-17L-26 27H-32ZM-19 -14H19V21H-19Z",night);
  cut("M-26 -14V-19L0 -40L26 -19V-14Z",ink);
  cut("M0 -40L26 -19H11Z",edge);
  strip(-16,-11,32,24,light);
  rule("M-7 -11V14M7 -11V14M-30 20V9H30V20M0 -39V-65",night,2.4);
  disc(0,-40,4,edge);
  cut("M1 -64Q10 -60 22 -61L1 -52Z",tone(ink, "#de4d49"));
  glow(0,0,76,light + "c9");
  disc(0,0,8,"#ffffff");
  cut("M-128 234V197L-94 169H-53L-20 195V234Z", half);
  cut("M-129 232V197L-94 169L-65 197V232Z", edge);
  cut("M-134 196L-96 164H-53L-18 196H-64L-95 172L-126 196Z", ink);
  for (let x = -114; x < -55; x += 16) strip(x,201,8,14,light);
  c.restore();
  c.save();
  c.scale(width / 410, 1);
  cut("M0 -145L36 -121L42 -116L76 -112L119 -101L168 -108L189 -96L214 -91L224 -67L250 -55L255 -31L287 -17L305 0H0Z",wash(-115,0,half,ink));
  cut("M0 -141L75 -112L119 -101L165 -108L192 -96L215 -92L171 -96L114 -90L71 -103Z",edge);
  cut("M24 -121L71 -103L126 -91L97 0H0V-88ZM215 -91L227 -66L250 -54L254 -33L243 -46L232 -42Z",ink);
  cut("M0 -73L81 -57L83 -42L147 -38L183 -10L251 2H0Z",night);
  c.restore();
}

export function pine(p: Press, x: number, base: number, height: number, stock: string, rand: Rng) {
  const { c, strip, cut } = p;
  c.save();
  c.translate(x,base);
  c.scale(height / 100, height / 100);
  strip(-1.6,-95,3.2,96,stock);
  const bough = new Path2D();
  for (const side of [-1,1]) {
    bough.moveTo(0,-100);
    for (let i = 0; i < 12; i++) {
      const w = (4 + 1.46 * i) * (.72 + .56 * rand()) * side;
      const y = -92 + 6.62 * i;
      bough.lineTo(w * .62,y - 2);
      bough.lineTo(w,y);
      bough.lineTo(w * .35,y - rand() * 3);
    }
    bough.lineTo(0,-10);
  }
  cut(bough,stock);
  c.restore();
}

function woods(p: Press, width: number, rand: Rng) {
  const { c, cut, strip, rule, glow, tone, light, night, edge, ink } = p;
  const green = tone("#454645", "#205057");
  for (const i of [0,1,2]) {
    const shade = [green, tone("#393735", "#172f44"), ink][i];
    for (let x = 0; x < width * (1 - i * .12); x += 12 + i * 6) {
      const y = -171 * (1 - x / width) + i * 45;
      strip(x-8, y, 38, Math.max(-y,0), shade);
      pine(p,x,y + 25, (109 + 81 * rand()) * (1.7 - x / width),shade,rand);
    }
  }
  c.save();
  c.translate(width * .405, -96);
  cut("M-74 0V-63L-34 -107H25L72 -61V0Z",edge);
  cut("M-74 0V-63H-5V0Z",ink);
  for (let y = -54; y < 0; y += 7) strip(-72,y,143,1,night+"aa");
  strip(-46,-118,14,56,ink);
  cut("M-87 -58L-37 -114H29L86 -58H75L29 -99L-3 -58Z",night);
  rule("M-87 -58L-37 -114H29L86 -58",light,4);
  for (const x of [-61,-35,7,44]) {
    strip(x-3,-47,22,32,night);
    strip(x,-44,16,26,light);
    strip(x+7,-44,2,26,ink);
    strip(x,-34,16,2,ink);
  }
  glow(19,-26,87,light+"79");
  c.restore();
  for (const x of [-.04,.04,.12,.23,.69,.8]) {
    pine(p,x * width,10,(.99 - x) * (339 + 202 * rand()),night,rand);
  }
}

export function drawStation(p: Press, station: Station, width: number, right: boolean) {
  const { c } = p;
  const rand = createRng(right ? 512 : 154);
  c.save();
  c.translate(right ? width : 0, 672);
  const size = Math.min(1, width / 850 + .17);
  c.scale(right ? -size : size, size);
  const extent = width / (2 * size);
  // Only print the bank above the rail so it doesn't cover distant reflections.
  c.beginPath();
  c.rect(0,-672 / size,extent,672 / size);
  c.clip();
  if (station === "city") rooftops(p,extent,rand);
  if (station === "forest") woods(p,extent,rand);
  if (station === "coast") lighthouse(p,extent);
  c.restore();
}
