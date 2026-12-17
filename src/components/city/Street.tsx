import { memo, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";

import { address, WINDOWS } from "@/domain/city";
import type { Memory } from "@/domain/memory";
import { Icon } from "@/components/letter/Details";
import { grain } from "@/components/letter/art/tools";

import { pressPaper } from "./art/paper";
import { drawHouses } from "./art/houses";
import { drawShops } from "./art/shops";
import { drawHorizon } from "./art/sky";
import { drawWindows, LIGHTS } from "./art/windows";
import { reflect } from "./art/river";
import styles from "./city.module.css";

export const Horizon = memo(function Horizon({ paper }: { paper: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const host = canvas.parentElement!;
    host.style.setProperty("--grain", grain());
    const observer = new ResizeObserver(() => {
      const c = canvas.getContext("2d");
      if (!c || !host.clientHeight) return;
      const scale = Math.min(2, window.devicePixelRatio);
      canvas.width = host.clientWidth * scale;
      canvas.height = host.clientHeight * .61 * scale;
      const unit = host.clientHeight * scale / 1000;
      c.scale(unit, unit);
      drawHorizon(c, canvas.width / unit, paper);
      if (paper) pressPaper(c);
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, [paper]);
  return <canvas aria-hidden className={styles.sky} ref={ref} />;
});

type Lights = ReadonlyMap<number, Memory>;
const Painting = memo(function Painting({ lights, paper }: { lights: Lights; paper: boolean }) {
  const houses = useRef<HTMLCanvasElement>(null);
  const river = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = houses.current!;
    const c = canvas.getContext("2d");
    if (!c) return;
    const scale = Math.min(2, Math.max(1, devicePixelRatio * canvas.clientWidth / 1800));
    canvas.width = Math.round(1800 * scale);
    canvas.height = Math.round(550 * scale);
    c.scale(canvas.width / 1800, canvas.height / 550);
    c.translate(0, -300);
    drawHouses(c, paper);
    drawWindows(c, lights, paper);
    drawShops(c, paper);
    if (paper) pressPaper(c);
    return reflect(river.current!, canvas, paper);
  }, [lights, paper]);
  return (
    <>
      <canvas aria-hidden className={styles.houses} ref={houses} />
      <canvas aria-hidden className={styles.river} ref={river} />
    </>
  );
});

export type StreetView = {
  center: () => number;
  goTo: (slot: number) => void;
};

type Props = {
  ref: Ref<StreetView>;
  lights: Lights;
  paper: boolean;
  highlight?: number;
  choose: (slot: number) => void;
};

function behavior() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
}

export function Street({ ref, lights, paper, highlight, choose }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const street = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState(40);
  const drag = useRef<{ start: number; left: number; dragged: boolean } | null>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    if (highlight == null || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = street.current?.querySelector<HTMLElement>("[data-highlight=true] i");
    if (!target) return;
    // The fold crosses the canal and lands on the actual window, even while
    // the street is moving to centre the new light.
    const rect = target.getBoundingClientRect();
    const dx = window.innerWidth / 2 - (rect.left + rect.width / 2);
    const dy = window.innerHeight * .86 - (rect.top + rect.height / 2);
    const flight = target.animate([
      { transform: `translate(${dx}px,${dy}px) rotate(-23deg) scale(2)`, opacity: 0 },
      { transform: `translate(${dx * .76 - 38}px,${dy * .55}px) rotate(12deg) scale(1.7)`, opacity: 1, offset: .33 },
      { transform: "translate(16px,-25px) rotate(24deg)", opacity: 1, offset: .78 },
      { transform: "scale(.2)", opacity: 0 },
    ], { duration: 940, easing: "ease-out" });
    return () => flight.cancel();
  }, [highlight]);

  useImperativeHandle(ref, () => ({
    center() {
      const el = viewport.current!;
      return (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth * 1800;
    },
    goTo(slot) {
      const el = viewport.current!;
      el.scrollTo({ left: WINDOWS[slot].x * el.scrollWidth / 1800 - el.clientWidth / 2, behavior: behavior() });
      setFocus(slot);
    },
  }), []);

  useEffect(() => {
    const el = viewport.current!;
    const pan = () => {
      const left = el.scrollLeft > 2;
      const right = el.scrollWidth - el.clientWidth - el.scrollLeft > 2;
      setEdges(old => old.left === left && old.right === right ? old : { left, right });
    };
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    let width = el.clientWidth;
    let length = el.scrollWidth;
    const observer = new ResizeObserver(() => {
      // On rotation, keep the same part of the street in view.
      if (width !== el.clientWidth || length !== el.scrollWidth) {
        const center = (el.scrollLeft + width / 2) / length;
        width = el.clientWidth;
        length = el.scrollWidth;
        el.scrollLeft = center * length - width / 2;
      }
      pan();
    });
    observer.observe(el);
    observer.observe(street.current!);
    el.addEventListener("scroll", pan, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", pan);
    };
  }, []);

  function pan(direction: number) {
    const el = viewport.current!;
    el.scrollBy({ left: direction * el.clientWidth * .72, behavior: behavior() });
  }

  return (
    <>
      <div className={styles.viewport} ref={viewport} tabIndex={-1}
        onPointerDown={(e) => {
          drag.current = e.pointerType === "mouse" && e.button === 0
            ? { start: e.clientX, left: e.currentTarget.scrollLeft, dragged: false } : null;
        }}
        onPointerMove={(e) => {
          const state = drag.current;
          if (!state || !e.buttons) return;
          const distance = state.start - e.clientX;
          if (Math.abs(distance) < 6 && !state.dragged) return;
          state.dragged = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.scrollLeft = state.left + distance;
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
      >
        <div ref={street} className={styles.street} role="group" aria-label="Windows along the canal. Use the arrow keys to explore.">
          <Painting lights={lights} paper={paper} />
          {WINDOWS.map(({ x, y }, slot) => {
            const memory = lights.get(slot);
            return (
              <button type="button" key={slot} className={styles.window}
                aria-label={`${memory ? "Read memory" : "Light a window"} · ${address(slot)}`}
                data-lit={!!memory} data-highlight={highlight === slot} data-slot={slot}
                style={{ left: x / 18 + "%", top: y / 10 + "%", "--lamp": memory && (paper ? "#ffffff" : LIGHTS[memory.color]),
                  "--delay": -(slot * 0.87) % 4 + "s" } as CSSProperties}
                onClick={() => choose(slot)}
                tabIndex={focus === slot ? 0 : -1}
                onFocus={() => setFocus(slot)}
                onKeyDown={(e) => {
                  const dx = e.key === "ArrowRight" ? 62 : e.key === "ArrowLeft" ? -62 : 0;
                  const dy = e.key === "ArrowDown" ? 78 : e.key === "ArrowUp" ? -78 : 0;
                  if (!dx && !dy) return;
                  e.preventDefault();
                  const next = WINDOWS.findIndex(point => point.y === y + dy && Math.abs(point.x - x - dx) <= 14);
                  street.current?.querySelector<HTMLButtonElement>(`[data-slot="${next}"]`)?.focus();
                }}
              >
                <span aria-hidden>{memory ? "✦" : "+"}</span>
                {highlight === slot && <i aria-hidden />}
              </button>
            );
          })}
        </div>
      </div>
      {edges.left && <button className={styles.panLeft} type="button" aria-label="Move left along the canal" onClick={() => pan(-1)}><Icon name="left" /></button>}
      {edges.right && <button className={styles.panRight} type="button" aria-label="Move right along the canal" onClick={() => pan(1)}><Icon name="right" /></button>}
    </>
  );
}
