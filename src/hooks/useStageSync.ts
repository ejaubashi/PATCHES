import { useEffect } from "react";

import { sceneFloat, sceneProgress, stepAt, type SceneSpan } from "@/domain/timeline";
import { useUiStore } from "@/state/ui";
import { emitBlast, emitRipple, stage, stageTime, toNdc } from "@/wall/stage";

const TUNNEL_SCENE = 2;
const TUNNEL_BEATS = { count: 4, start: 0.24, end: 0.72 } as const;
const TAP_SLOP = 10;

function onInterface(event: PointerEvent): boolean {
  return event.target instanceof Element && !!event.target.closest("button, a, input, textarea, .note");
}

/**
 * Feeds scroll position and pointer movement to the wall, and mirrors the few
 * values the DOM cares about (current scene, tunnel beat) into React state.
 */
export function useStageSync(): void {
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-scene]"));
    let spans: SceneSpan[] = [];
    const measure = () => {
      spans = sections.map((section) => ({
        top: section.getBoundingClientRect().top + window.scrollY,
        height: section.offsetHeight,
      }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    sections.forEach((section) => observer.observe(section));

    let frame = 0;
    const tick = () => {
      const scrollY = window.scrollY;
      const viewport = window.innerHeight;
      stage.progress = sceneFloat(scrollY, viewport, spans);
      spans.forEach((span, index) => {
        stage.scenes[index] = sceneProgress(scrollY, viewport, span);
      });

      const ui = useUiStore.getState();
      const scene = Math.round(stage.progress);
      if (scene !== ui.scene) ui.setScene(scene);
      const step = stepAt(stage.scenes[TUNNEL_SCENE], TUNNEL_BEATS.count, TUNNEL_BEATS.start, TUNNEL_BEATS.end);
      if (step !== ui.tunnelStep) ui.setTunnelStep(step);

      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    let tap: { x: number; y: number } | null = null;
    const track = (event: PointerEvent) => {
      if (!event.isPrimary) return;
      if (event.pointerType === "touch") {
        if (onInterface(event)) return;
        if (tap && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > TAP_SLOP) tap = null;
      }
      const { x, y } = toNdc(event.clientX, event.clientY);
      stage.pointer.x = x;
      stage.pointer.y = y;
      stage.pointer.lastMove = stageTime();
      stage.pointer.present = true;
    };
    const press = (event: PointerEvent) => {
      tap = null;
      if (!event.isPrimary) return;
      track(event);
      // A finger lands somewhere new; that is not a sweep from where the last one lifted.
      if (event.pointerType !== "mouse") stage.pointer.jumped = true;
      if (stage.signal === "draw" && useUiStore.getState().scene === 1) return;
      // Wait until lift before disturbing the wall. A swipe or pinch cancels the tap.
      if (event.pointerType === "touch") {
        if (!onInterface(event)) tap = { x: event.clientX, y: event.clientY };
        return;
      }
      if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) return;
      emitRipple(stage.pointer.x, stage.pointer.y);
      if (!onInterface(event)) emitBlast(stage.pointer.x, stage.pointer.y);
    };
    const leave = () => {
      tap = null;
      stage.pointer.present = false;
    };
    const release = (event: PointerEvent) => {
      if (event.pointerType !== "touch" || !event.isPrimary) return;
      if (tap) {
        const { x, y } = toNdc(tap.x, tap.y);
        emitRipple(x, y);
        emitBlast(x, y);
      }
      leave();
    };

    window.addEventListener("resize", measure);
    window.addEventListener("pointermove", track, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    window.addEventListener("pointercancel", leave, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", track);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", leave);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);
}
