import { memo, useEffect, useRef } from "react";

import { grain } from "@/components/letter/art/tools";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { Station } from "@/domain/tickets";
import { createTrain } from "./art/train";

import styles from "./tickets.module.css";

export const Railway = memo(function Railway({ from, to, paper, replay }: {
  from: Station; to: Station; paper: boolean; replay: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  useEffect(() => {
    const node = canvas.current!;
    const c = node.getContext("2d", { alpha: false });
    if (!c) return;
    node.parentElement!.style.setProperty("--grain", grain());
    const draw = createTrain(from, to, paper);
    let elapsed = replay ? 0 : 4000, last = performance.now(), frame = 0;
    const paint = () => {
      // In landscape the ticket sits on the right, so hold the locomotive
      // on the open side of the viaduct when motion is reduced.
      const landscape = node.clientHeight < 540 && node.clientWidth > node.clientHeight;
      draw(c, reduce && landscape ? .31 : (elapsed % 8000) / 8000);
    };
    const resize = new ResizeObserver(() => {
      const w = node.clientWidth, h = node.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(devicePixelRatio, 2, Math.sqrt(1700000 / (w * h)));
      node.width = Math.round(w * scale);
      node.height = Math.round(h * scale);
      paint();
    });
    resize.observe(node);
    const tick = (now: number) => {
      if (!document.hidden && now - last >= 1000 / 32) {
        elapsed += Math.min(120, now - last);
        last = now;
        paint();
      }
      frame = requestAnimationFrame(tick);
    };
    if (!reduce) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [from, to, paper, reduce, replay]);

  return <canvas aria-hidden ref={canvas} className={styles.railway} />;
});
