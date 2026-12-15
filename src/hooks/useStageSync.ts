import { useEffect } from "react";

import { sceneFloat, sceneProgress, stepAt, type SceneSpan } from "@/domain/timeline";
import { useUiStore } from "@/state/ui";
import { emitBlast, emitRipple, stage, stageTime, toNdc } from "@/wall/stage";

const TUNNEL_SCENE = 2;
const TUNNEL_BEATS = { count: 4, start: 0.24, end: 0.72 } as const;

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

    const track = (event: PointerEvent) => {
      const { x, y } = toNdc(event.clientX, event.clientY);
      stage.pointer.x = x;
      stage.pointer.y = y;
      stage.pointer.lastMove = stageTime();
      stage.pointer.present = true;
    };
    const press = (event: PointerEvent) => {
      track(event);
      // A finger lands somewhere new; that is not a sweep from where the last one lifted.
      if (event.pointerType !== "mouse") stage.pointer.jumped = true;
      // Typing a note should not shake the wall.
      if (event.target instanceof HTMLTextAreaElement) return;
      emitRipple(stage.pointer.x, stage.pointer.y);
      // Only a press on the bare wall knocks notes off; controls and paper notes are spared.
      const onInterface = event.target instanceof Element && event.target.closest("button, a, .note") !== null;
      if (!onInterface) emitBlast(stage.pointer.x, stage.pointer.y);
    };
    const leave = () => {
      stage.pointer.present = false;
    };

    window.addEventListener("resize", measure);
    window.addEventListener("pointermove", track, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", track);
      window.removeEventListener("pointerdown", press);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);
}
