import { useLayoutEffect, useEffectEvent, useRef } from "react";

import { Icon } from "@/components/letter/Details";
import { smoothstep } from "@/domain/math/scalar";

import { paintCrossing, printStreet } from "./print";
import styles from "./voyage.module.css";

export type Frame = "sail" | "canal" | "sea" | "stamp";

function Postmark() {
  return (
    <svg aria-hidden className={styles.mark} viewBox="0 0 220 124" fill="none" stroke="currentColor">
      {[41, 52, 63, 74, 85].map(y => (
        <path key={y} d={`M3 ${y}q14 -9 32 0t34 0 34 0 34 0`} strokeWidth="2.3" />
      ))}
      <circle cx="158" cy="62" r="58" strokeWidth="3" />
      <circle cx="158" cy="62" r="52" strokeWidth="1.6" strokeDasharray="2 3" />
      <path d="M119 49h78m-78 27h78" strokeWidth="2.5" />
      <g fill="currentColor" stroke="none" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
        <text x="158" y="40" fontSize="13" letterSpacing="2">CITY</text>
        <text x="158" y="68" fontSize="16">05 NOV 21</text>
        <text x="158" y="96" fontSize="14" letterSpacing="1">NO. 87</text>
      </g>
    </svg>
  );
}

type Props = {
  frame: Frame;
  paper: boolean;
  onPlay: () => void;
  onLand: () => void;
  firstVisit: boolean;
};

export function Stamp({ frame, paper, onPlay, onLand, firstVisit }: Props) {
  const film = useRef<HTMLCanvasElement>(null);
  const land = useEffectEvent(onLand);
  const playing = frame !== "stamp";

  useLayoutEffect(() => {
    const canvas = film.current!;
    const c = canvas.getContext("2d", { alpha: false });
    if (!c) {
      if (playing) land();
      return;
    }
    const street = printStreet(paper);
    if (!playing) {
      canvas.width = 900;
      canvas.height = 675;
      paintCrossing(c, 4 / 3, 1, paper, street);
      return;
    }

    // The picture never swaps elements. Expand from the actual printed
    // rectangle to the viewport, then bring its four edges back to the stamp.
    const picture = canvas.parentElement!;
    const sheet = picture.parentElement!;
    const stage = canvas.closest("dialog")!;
    let rect: DOMRect;
    let w = 0, h = 0, elapsed = 0, id = 0;
    let last = performance.now();
    const draw = () => {
      if (!w || !h) return;
      const reveal = smoothstep(4780, 6650, elapsed);
      const width = w + (rect.width - w) * reveal;
      const height = h + (rect.height - h) * reveal;
      const x = rect.left * (reveal - 1), y = rect.top * (reveal - 1);
      sheet.style.transform = `translate(${x}px,${y}px) scale(${width / rect.width},${height / rect.height})`;
      if (reveal > 0) stage.style.setProperty("--arrive", String(smoothstep(.70, .97, reveal)));
      const time = frame === "canal" ? .25 : frame === "sea" ? .94 : Math.min(1, elapsed / 5750);
      paintCrossing(c, width / height, time, paper, street);
    };
    const resize = () => {
      w = stage.clientWidth;
      h = stage.clientHeight;
      if (!w || !h) return;
      sheet.style.removeProperty("transform");
      rect = picture.getBoundingClientRect();
      const bounds = sheet.getBoundingClientRect();
      sheet.style.transformOrigin = `${rect.left - bounds.left}px ${rect.top - bounds.top}px`;
      const scale = Math.min(2, devicePixelRatio, Math.sqrt(1550000 / (w * h)));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      draw();
    };
    const tick = (now: number) => {
      if (!document.hidden && now - last >= 1000 / 36) {
        elapsed += Math.min(100, now - last);
        last = now;
        if (elapsed >= 6650) return land();
        draw();
      }
      id = requestAnimationFrame(tick);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    observer.observe(picture);
    resize();
    if (frame === "sail") id = requestAnimationFrame(tick);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(id);
      sheet.style.removeProperty("transform");
      sheet.style.removeProperty("transform-origin");
      stage.style.removeProperty("--arrive");
    };
  }, [paper, frame, playing]);

  return (
    <button className={styles.stamp} type="button" onClick={onPlay}>
      <span className={styles.print}>
        <span className={styles.picture}>
          <canvas aria-hidden ref={film} />
        </span>
        <span aria-hidden className={styles.denomination}>87</span>
        <span aria-hidden className={styles.legend}><b>PATCHES</b> <span>✦</span> THE CROSSING</span>
      </span>
      <Postmark />
      <span className={styles.hint}>
        <Icon name={firstVisit ? "next" : "replay"} size={17} />
        {firstVisit ? "Tap the stamp to follow the boat" : "Replay the crossing"}
      </span>
    </button>
  );
}
