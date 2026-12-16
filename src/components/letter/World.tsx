import { memo, useEffect, useRef } from "react";

import type { Letter } from "@/domain/letter";

import { drawCity } from "./art/city";
import { drawCoast } from "./art/coast";
import { drawForest } from "./art/forest";
import { drawSky } from "./art/sky";
import { random } from "./art/tools";
import styles from "./letter.module.css";

const layers = ["sky", "far", "middle", "near"] as const;
const scenes = { city: drawCity, coast: drawCoast, forest: drawForest };

function grain() {
  const rand = random(87);
  const tile = document.createElement("canvas");
  tile.width = tile.height = 192;
  const c = tile.getContext("2d");
  if (!c) return "none";
  const pixels = c.createImageData(192, 192);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data.fill(rand() * 255, i, i + 3);
    pixels.data[i + 3] = 255;
  }
  c.putImageData(pixels, 0, 0);
  return `url(${tile.toDataURL()})`;
}

/** Paint each paper cutout once. Pointer depth and the rising scenery use compositor transforms. */
export const World = memo(function World({ world }: { world: Letter["world"] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = ref.current!;
    const container = scene.parentElement!;
    container.style.setProperty("--grain", grain());
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const move = (event: PointerEvent) => {
      if (motion.matches || event.pointerType !== "mouse") return;
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      scene.style.setProperty("--x", `${x * -24}px`);
      scene.style.setProperty("--y", `${y * -14}px`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  useEffect(() => {
    const scene = ref.current!;
    const canvases = scene.querySelectorAll("canvas");
    function paint() {
      const w = scene.clientWidth;
      const h = scene.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio, 2, Math.sqrt(2_000_000 / (w * h)));
      layers.forEach((layer, i) => {
        const canvas = canvases[i];
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.scale(canvas.width / w, canvas.height / h);
        if (layer === "sky") drawSky(ctx, w, h, world);
        else scenes[world](ctx, w, h, layer);
      });
    }
    const observer = new ResizeObserver(paint);
    observer.observe(scene);
    return () => observer.disconnect();
  }, [world]);

  return (
    <div className={styles.world} aria-hidden ref={ref}>
      {layers.map((layer) => <canvas key={layer} className={styles[layer]} />)}
      <div className={styles.motes}>
        {Array.from({ length: 28 }, (_, i) => (
          <i key={i} style={{
            left: (i * 43) % 100 + "%",
            top: (i * 73 + 17) % 96 + "%",
            animationDelay: -i * 1.07 + "s",
            animationDuration: (i % 7) + 6 + "s",
          }} />
        ))}
      </div>
    </div>
  );
});
