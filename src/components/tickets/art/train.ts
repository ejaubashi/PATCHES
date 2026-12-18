import { pulp } from "@/components/art/stock";
import { createRng, fbm } from "@/domain/random";
import type { Station } from "@/domain/tickets";
import { drawEngine } from "./engine";
import { press, turn, type Press } from "./press";
import { drawStation, pine } from "./stations";

const rail = 672;
const water = 867;

function moon(width: number) {
  return { x: width / 2, y: 354, r: Math.min(width * .244, 181) };
}

function nightfall(p: Press, width: number) {
  const { c, wash, tone, strip, disc, rule, glow, edge, light } = p;
  const rand = createRng(4096);
  strip(0,0,width,1000,wash(0,637,tone("#100f10","#0c1131"),tone("#302f31","#36295d"),
    tone("#8f8b86","#a45279"),tone("#e6dfd0","#ffab60")));
  for (let i = 0; i < width * .31; i++) {
    const x = width * rand(), y = 455 * rand();
    const r = .55 + rand() ** 5 * 2.45;
    disc(x,y,r,light);
    if (r > 2.15) {
      glow(x,y,r * 6,light+"80");
      rule(`M${x} ${y - r * 3.5}v${r * 7}M${x - r * 2.4} ${y}h${r * 4.8}`, light, 1.6);
    }
  }

  const { x, y, r } = moon(width);
  glow(x,y,r * 2.5,light+"bb");
  c.save();
  c.translate(x,y);
  c.beginPath();
  for (let i = 0; i < 160; i++) {
    c.rotate(turn / 160);
    c.moveTo(r + 8,0);
    c.lineTo(r + 10 + (i % 5 === 0 ? 46 : 13 * rand()),0);
  }
  c.strokeStyle = light+"91";
  c.lineWidth = 1.6;
  c.stroke();
  disc(0,0,r,wash(-r,r,"#fffdf2",light,edge));
  c.clip();
  // Draw crater rims as concentric sheets of translucent tissue.
  for (let i = 0; i < 87; i++) {
    const u = (2 * rand() - 1) * r, v = (2 * rand() - 1) * r, radius = (2 + 23 * rand() ** 3);
    disc(u,v,radius,"#fffef949");
    disc(u,v + 2,radius,tone("#3732301b","#b54c2317"));
  }
  c.restore();

  // A ragged horizon with broken white edges and shadows under each sheet.
  for (let row = 0; row < 5; row++) {
    const silhouette = new Path2D();
    for (let i = -2; i < width + 4; i += 3) {
      const side = Math.abs(i * 2 / width - 1);
      const n = fbm(i / 137, row + 97, 971, 5);
      const height = 472 + row * 74 - side * 177 + (n - .45) * 156 + rand() * 6;
      silhouette.lineTo(i, height);
    }
    const toneAtEdge = [tone("#c9c4bd","#f4916e"),tone("#a5a2a0","#cd6c6d"),
      tone("#777574","#9e5469"),tone("#474445","#603961"),tone("#262427","#302143")][row];
    const sheet = new Path2D(silhouette);
    sheet.lineTo(width,water);
    sheet.lineTo(0,water);
    p.cut(sheet,wash(310 + row * 73,580 + row * 75,toneAtEdge,light));
    rule(silhouette, light+"b0", 2);
    c.save();
    c.clip(sheet);
    c.beginPath();
    for (let i = -210; i < width + 100; i += 6) {
      c.moveTo(i,650 + row * 73);
      c.lineTo(i + 198,255 + row * 73);
    }
    c.strokeStyle = "#18122926";
    c.lineWidth = .85;
    c.stroke();
    c.restore();
  }
}

function viaduct(p: Press, w: number) {
  const { c, cut, strip, rule, disc, wash, ink, night, half, edge, light } = p;
  c.save();
  c.translate(w / 2, rail);
  const gap = Math.min(196, w / 3.6);
  const n = Math.ceil(w / (2 * gap));
  const stone = wash(15,water - rail,ink,half,ink);
  for (let i = -n; i <= n; i++) {
    c.save();
    c.translate(i * gap, 0);
    c.scale(gap / 172, 1);
    // Each arch has a second, offset cutout for the underside of the vault.
    const vault = new Path2D("M-87 5H87V197H73V112C73 19-73 19-73 112V197H-87Z");
    c.translate(10,9);
    cut(vault,night);
    c.translate(-10,-9);
    cut(vault,stone);
    rule("M-73 196V112C-73 19 73 19 73 112V196",edge,2.5);
    c.beginPath();
    c.arc(0,112,81,Math.PI,turn);
    c.strokeStyle = night;
    c.lineWidth = 2;
    c.stroke();
    for (let j = 0; j < 19; j++) {
      const angle = j * Math.PI / 18;
      const x = Math.cos(angle), y = -Math.sin(angle);
      rule(`M${73*x} ${112+73*y}l${8*x} ${8*y}`,night,1.8);
    }
    for (let y = 123; y < 193; y += 14) strip(-98,y,25,1.6,night);
    cut("M-9 24H9L5 49H-5Z",edge);
    strip(-101,106,31,9,night);
    strip(-101,106,31,2,edge);
    disc(-86,53,14,night);
    disc(-86,53,11,half);
    disc(-86,53,9,ink);
    c.restore();
  }
  strip(-w / 2,0,w,21,night);
  for (let x = -w / 2; x < w / 2; x += 16) strip(x,5,8,10,half);
  strip(-w / 2,1,w,1.8,light);
  strip(-w / 2,15,w,1.8,edge);
  c.restore();
}

function river(p: Press, w: number) {
  const { c, strip, wash, light, edge, night, ink } = p;
  const rand = createRng(345);
  strip(0,water,w,1000 - water,wash(water,1000,edge,ink,night));
  // Reverse the print in narrow rippled bands under the arches.
  c.globalAlpha = .67;
  const scale = c.canvas.height / 1000;
  for (let i = 0; i < 133; i += 2) {
    const dx = (rand() - .5) * (4 + i * .29);
    c.drawImage(c.canvas,0,(water - i * 1.6 - 4) * scale,c.canvas.width,scale * 4,
      dx,water+i,w,2);
  }
  for (let i = 0; i < 414; i++) {
    const y = water + rand() * 130;
    const x = rand() * w;
    c.globalAlpha = rand() * .5;
    strip(x,y,rand() * 64,rand() * 3, i % 2 ? light : ink);
  }
  c.globalAlpha = 1;
}

// Draw the scenery in one pass so it can be reused for every film frame.
function printView(c: CanvasRenderingContext2D, from: Station, to: Station, paper: boolean) {
  const p = press(c,paper);
  const scale = c.canvas.height / 1000;
  const w = c.canvas.width / scale;
  c.save();
  c.scale(scale,scale);
  nightfall(p,w);
  drawStation(p,from,w,false);
  drawStation(p,to,w,true);
  viaduct(p,w);
  river(p,w);

  const rand = createRng(29);
  for (const right of [false,true]) {
    c.save();
    c.translate(right ? w : 0,1000);
    c.scale(right ? -1 : 1,1);
    const reach = Math.min(480,w * .43);
    for (let i = 0; i < 29; i++) {
      const x = i / 29;
      pine(p,x * reach,62, (1 - x) * (159 + rand() * 192) + 52,p.night,rand);
    }
    c.restore();
  }
  c.restore();
  c.fillStyle = pulp(c);
  c.globalAlpha = paper ? .7 : .37;
  c.fillRect(0,0,c.canvas.width,c.canvas.height);
  c.globalAlpha = 1;
}

/** Logical print height is 1000, with the track at 672 and water at 867.
 * Retain the painter while a scene plays. t travels a full circuit in eight seconds. */
export function createTrain(from: Station, to: Station, paper: boolean) {
  const backing = document.createElement("canvas");
  const plate = backing.getContext("2d", { alpha: false });
  let printed = false;
  return (c: CanvasRenderingContext2D, t: number) => {
    const { width, height } = c.canvas;
    if (!width || !height) return;
    if (plate && (!printed || backing.width !== width || backing.height !== height)) {
      backing.width = width;
      backing.height = height;
      printView(plate,from,to,paper);
      printed = true;
    }
    c.save();
    c.resetTransform();
    if (plate) c.drawImage(backing,0,0);
    else printView(c,from,to,paper);
    const scale = height / 1000;
    const w = width / scale;
    c.scale(scale,scale);
    c.translate(0,rail);
    drawEngine(c,w,t,paper);
    c.restore();
  };
}
