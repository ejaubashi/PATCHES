import { clamp, smoothstep } from "@/domain/math/scalar";
import { EYE, HORIZON, swell, type Journey } from "@/domain/ocean";
import { NOTE_COLORS } from "@/domain/palette";
import { createRng, hash1 } from "@/domain/random";
import { gradient } from "@/components/letter/art/tools";

type RGB = [number, number, number];
type Ctx = CanvasRenderingContext2D;

function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function ink([r, g, b]: RGB) {
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

// Build a small lookup table for each sky colour. The moonlit faces keep a
// little of their fluorescent pigment even when the light catches their edges.
const stocks = NOTE_COLORS.map(({ hex }) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as RGB);
const seaInks: RGB[] = [[59,133,175],[29,165,179],[74,169,208],[112,99,186],[122,102,184],[46,112,162]];
function grey(value: number): RGB {
  return [value, value, value];
}

function palette(dawn: number, paper: boolean) {
  const shadow: RGB = paper ? grey(4 + dawn * 18) : mix([4,8,24], [37,32,63], dawn);
  const pearl: RGB = paper ? grey(255) : mix([255,242,184], [255,250,195], dawn);
  const glint: RGB = paper ? grey(227 + dawn * 28) : mix([239,204,147], [255,171,90], dawn);
  const graphite = [92, 116, 82, 166, 70, 134];
  return stocks.map((color, i) => {
    const cool = paper ? grey(graphite[i] + dawn * (207 - graphite[i]) * .75) : mix(seaInks[i], [238,134,115], dawn);
    const lit = paper ? grey(200 + dawn * 39) : mix(cool, color, .68);
    return [cool, lit, glint].map(hue => {
      return Array.from({ length: 64 }, (_, index) => {
        const level = index / 63;
        return ink(level < .72 ? mix(shadow, hue, level / .72) : mix(hue, pearl, (level - .72) / .28));
      });
    });
  });
}

export type Ripple = { x: number; z: number; start: number };

export function createSea(paper: boolean) {
  let phase = -1;
  let colors: ReturnType<typeof palette>;
  const random = createRng(56);
  const flecks = Array.from({length: 1000}, () => ({
    x: random() * 1.1 - .55, d: random(), length: random() ** 2, t: random() * Math.PI * 2,
  }));

  return function paint(c: Ctx, w: number, h: number, t: number, shot: Journey, ripples: Ripple[]) {
    const { travel, storm, sunrise } = shot;
    const horizon = h * HORIZON;
    const aspect = w / h;
    const nextPhase = Math.round(sunrise * 40);
    if (phase !== nextPhase) {
      phase = nextPhase;
      colors = palette(sunrise, paper);
    }

    // Distant wavelets are small enough to draw as dashes.
    const top = paper ? ink(grey(58 + 140 * sunrise)) : ink(mix([30,66,106], [239,143,109], sunrise));
    const deep = paper ? ink(grey(19 + 40 * sunrise)) : ink(mix([6,14,39], [69,48,81], sunrise));
    const floor = paper ? ink(grey(4 + 16 * sunrise)) : ink(mix([2,5,17], [20,18,45], sunrise));
    c.fillStyle = gradient(c, horizon, h * .72, top, deep, floor);
    c.fillRect(0, horizon, w, h - horizon);
    const glow = c.createRadialGradient(w / 2, horizon, 0, w / 2, horizon, Math.min(.38 * w, .29 * h));
    glow.addColorStop(0, paper ? "#ffffff" : "#fffaca");
    glow.addColorStop(.24, paper ? "#ffffff91" : "#ffc677b0");
    glow.addColorStop(1, paper ? "#ffffff00" : "#f5904700");
    c.fillStyle = glow;
    c.fillRect(0, horizon, w, h - horizon);
    for (const f of flecks) {
      const y = horizon + f.d * h * .123;
      const x = w * (.5 + f.x) + 4 * Math.sin(f.t + t);
      const flash = Math.sin(f.t + t * 1.32);
      const edge = (4 + 23 * f.length) * (w / 1200) + 1;
      const height = (.58 + f.d * f.d * 2.8) * h / 900;
      c.fillStyle = Math.abs(f.x * aspect) < .17 * f.length + .01 && flash > -.4
        ? (paper ? "#ffffffed" : "#fffbd4d9")
        : flash > .3 ? (paper ? "#ffffff44" : "#96cfff44") : (paper ? "#00000059" : "#03052359");
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + edge, y + height * flash);
      c.lineTo(x + edge + 1, y + height * (1 + flash));
      c.lineTo(x - 1, y + height);
      c.fill();
    }

    const step = clamp(.4 + aspect * .44, .6, 1.12);
    const far = Math.min(93, 72 * step / Math.sqrt(Math.min(2.2, aspect)));
    const first = Math.ceil((travel + 5.3) / step);
    const last = Math.floor((travel + far) / step);
    // Project the notes in depth order. Each sheet samples the wave at its
    // own centre and two edges to find its pitch and roll, plus a curled lip.
    for (let row = last; row >= first; row--) {
      const worldZ = row * step;
      const z = worldZ - travel;
      const count = Math.ceil((z * aspect * .5 + 2) / step);
      const fog = smoothstep(far * .46, far, z);
      const breakAt = .82 + .25 * Math.sin(worldZ * .23 - t * 2.6);
      c.globalAlpha = 1 - fog;
      for (let col = -count; col <= count; col++) {
        const seed = row * 1021 + col;
        const u = hash1(seed, 19), v = hash1(seed, 73), r = hash1(seed, 251);
        const x = (col + u * .43 + (row % 2) * .5 - .44) * step;
        const distance = z + (v - .5) * step * .39;
        const zoom = h / distance;
        const size = zoom * step;
        const across = x * zoom / w;
        if (Math.abs(across) > .5 + size / w) continue;

        let y = swell(x, worldZ, t) * shot.swell;
        for (const ripple of ripples) {
          const age = t - ripple.start;
          const dx = x - ripple.x, dz = worldZ - ripple.z;
          const delta = Math.sqrt(dx * dx + dz * dz) - age * 8;
          if (Math.abs(delta) < 3) y += Math.cos(delta * 1.1) * (1 - age / 2) * .62;
        }
        let crest = 0;
        if (storm > 0) {
          const bank = Math.abs(2 * across) - breakAt - .11 * Math.sin(t * 3) * Math.sign(x);
          const wall = Math.exp(-6 * bank * bank);
          crest = storm * wall * smoothstep(.15, .55, Math.abs(across) * 2);
          y += crest * (z * .38 + 2.2 + 3 * Math.sin(x * .5 + worldZ * .36 + t * 2.2));
        }
        const py = horizon + zoom * (EYE - y);
        if (py > h + size * 1.3 || py < -size) continue;
        const px = w / 2 + x * zoom - Math.sign(x) * crest * crest * size * 1.55;
        const sway = Math.sin(.49 * x + .62 * worldZ + t);
        const roll = (swell(x + .62, worldZ, t) * shot.swell - y + crest * z * .38) * .5;
        const pitch = (swell(x, worldZ + .63, t) * shot.swell - y + crest * z * .38) * .6;
        const dy = size * clamp(roll + (u - .5) * .09, -.66, .66);
        const dx = size * (.54 + (v - .5) * .16);
        const front = size * clamp((EYE - y) / distance * .62 + pitch + .055, -.6, .82);
        const skew = size * (across * aspect * .48 + (r - .5) * .33);
        const curl = size * (.018 + .14 * v * v + .04 * sway + crest * .18);
        const ax = px - dx - skew, ay = py - front + dy;
        const bx = px + dx - skew, by = py - front - dy - curl;
        const cx = px + dx + skew, cy = py + front - dy;
        const ex = px - dx + skew, ey = py + front + dy;

        const glint = Math.sin(.91 * x + .86 * worldZ + 1.54 * t + u * 3.8) * .5 + .5;
        const lane = 1 - smoothstep(.018, .104 + .063 * v + .72 / z, Math.abs(across * Math.max(aspect, .61)));
        const reflection = lane * (.16 + .87 * glint * glint);
        const light = (.045 + (.15 + .36 * v) * (sway * .35 + .54)) * (.68 + .46 * u)
          + .35 * crest + .105 * sunrise + .05 * Math.abs(roll);
        const kind = reflection > .19 ? 2 : r < .104 ? 1 : 0;
        const level = Math.min(63, Math.floor(63 * (light + reflection + (kind === 1 ? .29 : 0))));
        const inks = colors[Math.floor(hash1(seed, 47) * stocks.length)][kind];
        c.fillStyle = inks[level];
        c.beginPath();
        c.moveTo(ax, ay);
        c.quadraticCurveTo(px - skew, py - front + curl * .64, bx, by);
        c.lineTo(cx, cy);
        c.quadraticCurveTo(px + skew, py + front + curl * .37, ex, ey);
        c.fill();

        // A cut edge catches the light while the turned-under face
        // shades the layer behind it. Skip subpixel folds in the distance.
        if (paper && size > 31) {
          c.strokeStyle = inks[Math.min(63, level + 9 + Math.round(14 * glint))];
          c.lineWidth = Math.min(1.25, size * .012);
          c.beginPath();
          c.moveTo(ax, ay);
          c.quadraticCurveTo(px - skew, py - front + curl * .64, bx, by);
          c.stroke();
          c.fillStyle = inks[Math.floor(level * .4)];
          c.beginPath();
          c.moveTo(cx, cy);
          c.quadraticCurveTo(px + skew, py + front + curl * .37, ex, ey);
          c.lineTo(ex + skew * .09, ey + size * .027);
          c.lineTo(cx, cy + size * .012);
          c.fill();
        }
        if (size > 14 && (r < .65 || reflection > .24)) {
          c.fillStyle = inks[Math.min(63, level + (paper ? 23 : 12))];
          c.beginPath();
          c.moveTo(bx, by);
          c.lineTo(bx - dx * .37 + skew * .33, by + curl * .93 + front * .38);
          c.lineTo(bx - dx * .36, by + curl * .52 + dy * .36);
          c.fill();
        }
      }
    }
    c.globalAlpha = 1;
    const mist = c.createLinearGradient(0, horizon, 0, horizon + h * .148);
    mist.addColorStop(0, paper ? "#eee" : ink(mix([226,182,193], [255,238,172], sunrise)));
    mist.addColorStop(.21, paper ? ink(grey(101 + 105 * sunrise)) : ink(mix([76,102,168], [242,155,128], sunrise)));
    mist.addColorStop(1, "transparent");
    c.fillStyle = mist;
    c.globalAlpha = .35 * (1 - storm);
    c.fillRect(0, horizon, w, h * .148);
    c.globalAlpha = 1;
  };
}
