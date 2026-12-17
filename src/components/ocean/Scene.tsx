import { useEffect, useRef, type RefObject } from "react";

import { grain } from "@/components/letter/art/tools";
import { clamp } from "@/domain/math/scalar";
import { EYE, FOLD_MS, HORIZON, journey, VOYAGE_MS, type Phase } from "@/domain/ocean";
import { NOTE_COLORS } from "@/domain/palette";
import { createRng } from "@/domain/random";

import { paintBoat } from "./art/boat";
import { createSea, type Ripple } from "./art/sea";
import { drawSky } from "./art/sky";
import styles from "./ocean.module.css";

const stocks = ["#fcfcfc", "#777", "#bbb", "#222"];
const dust = createRng(819);
const spray = Array.from({ length: 330 }, (_, i) => ({
  x: dust(), y: dust(), size: dust(), time: dust() * Math.PI * 2,
  stock: stocks[i % stocks.length],
  color: NOTE_COLORS[i % NOTE_COLORS.length].hex,
}));

function airborne(c: CanvasRenderingContext2D, w: number, h: number, t: number, storm: number, paper: boolean) {
  for (const f of spray) {
    // When the sea breaks, the spray itself is loose sheets of paper.
    if (storm > .02) {
      const life = (t * .39 + f.time) % 1;
      const sign = f.x < .5 ? -1 : 1;
      const x = w * (.5 + sign * (.3 + .24 * f.y - life * .22));
      const y = h * (.56 + .09 * f.y - storm * (.35 + f.size * .37) * Math.sin(life * Math.PI));
      const size = Math.min(w, h) * (.004 + f.size * f.size * .019);
      c.save();
      c.translate(x, y);
      c.rotate(f.time + t * (2 + f.size));
      c.scale(1, Math.cos(t * 3.3 + f.time));
      c.fillStyle = paper ? f.stock : f.color;
      c.globalAlpha = storm * Math.sin(life * Math.PI);
      c.fillRect(-size * .5, -size * .5, size, size);
      c.restore();
    }
    const a = Math.sin(t * .81 + f.time);
    if (a > 0 && f.size > .58) {
      c.globalAlpha = a * a * .75;
      c.fillStyle = paper ? "#fff" : f.x > .5 ? "#fff6be" : "#c2eeff";
      const r = 1.65 * f.size;
      c.fillRect(f.x * w + 9 * Math.sin(t + f.time), h * (.31 + f.y * .57) + 10 * a, r, r);
      c.globalAlpha = 1;
    }
  }
}

type Props = {
  paper: boolean;
  phase: Phase;
  reduced: boolean;
  progress: RefObject<number>;
  change: (phase: Phase) => void;
};

// This component never receives the note. The boat, its reflection and all
// the pieces at sunrise are made exclusively from unmarked paper.
export function Scene({ phase, reduced, progress, change, paper }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const lastFold = useRef(1);
  const ripples = useRef<Ripple[]>([]);
  const clock = useRef(0);
  const painter = useRef<((stamp: number, fold: number) => void) | null>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext("2d", { alpha: false });
    if (!c) return;
    const skies = [document.createElement("canvas"), document.createElement("canvas")];
    const sea = createSea(paper);
    canvas.parentElement!.style.setProperty("--grain", grain());
    let w = 0, h = 0;
    const paint = (time: number, fold: number) => {
      lastFold.current = fold;
      if (!w || !h) return;
      const shot = journey(progress.current);
      c.drawImage(skies[0], 0, 0, w, h * .53);
      if (shot.sunrise > 0) {
        c.globalAlpha = shot.sunrise;
        c.drawImage(skies[1], 0, 0, w, h * .53);
        c.globalAlpha = 1;
      }
      ripples.current = ripples.current.filter(ripple => time - ripple.start < 2);
      sea(c, w, h, time, shot, ripples.current);
      airborne(c, w, h, time, shot.storm, paper);
      if (fold >= 0) paintBoat(c, w, h, time, shot, fold, paper);
    };

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(2, window.devicePixelRatio, Math.sqrt(1_650_000 / (w * h)));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      c.scale(canvas.width / w, canvas.height / h);
      skies.forEach((sky, i) => {
        sky.width = canvas.width;
        sky.height = Math.round(canvas.height * .53);
        const ctx = sky.getContext("2d")!;
        ctx.scale(sky.width / w, sky.height / (.53 * h));
        drawSky(ctx, w, h, i === 1, paper);
      });
      paint(clock.current, lastFold.current);
    };
    painter.current = paint;
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const ripple = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const depth = EYE / ((e.clientY - rect.top) / h - HORIZON);
      if (depth < 0 || depth > 65 || !Number.isFinite(depth)) return;
      const x = (e.clientX - rect.left - w / 2) * depth / h;
      ripples.current = [...ripples.current.slice(-2), { x, z: depth + journey(progress.current).travel, start: clock.current }];
    };
    canvas.addEventListener("pointerdown", ripple);
    return () => {
      observer.disconnect();
      painter.current = null;
      canvas.removeEventListener("pointerdown", ripple);
    };
  }, [progress, paper]);

  useEffect(() => {
    const running = phase === "sail" || phase === "fold";
    const duration = phase === "sail" ? VOYAGE_MS : FOLD_MS;
    let frame = 0;
    let elapsed = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (!document.hidden && (now - last >= 1000 / 32 || !elapsed || reduced)) {
        const delta = Math.min(Math.max(0, now - last), 200);
        elapsed += delta;
        clock.current += reduced ? 0 : delta / 1000;
        last = now;
        const part = reduced ? 1 : clamp(elapsed / duration, 0, 1);
        progress.current = phase === "dawn" ? 1 : phase === "sail" ? part : 0;
        painter.current?.(clock.current, phase === "write" ? -1 : phase === "fold" ? part : 1);
        if (running && part === 1) return change(phase === "sail" ? "dawn" : "ready");
      }
      if (!reduced && phase !== "write") frame = requestAnimationFrame(tick);
    };
    const reset = () => { last = performance.now(); };
    document.addEventListener("visibilitychange", reset);
    tick(last);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [phase, reduced, change, progress]);

  return <canvas aria-hidden className={styles.scene} ref={ref} />;
}
