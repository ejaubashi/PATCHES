"use client";

import { useEffect, useRef } from "react";

import { NOTE_COLORS } from "@/domain/palette";
import { mirrorFrame } from "@/domain/screen/mirror";
import { PixelScreen } from "@/domain/screen/PixelScreen";
import type { SignalId } from "@/domain/screen/signals";
import { useElementSize } from "@/hooks/useElementSize";
import { readCamera } from "@/wall/camera";
import { stage, stageTime } from "@/wall/stage";

/** When WebGL is unavailable, the same signals can drive a small canvas of flat notes. */
export function SignalFallback({ signal }: { signal: SignalId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { width, height } = useElementSize(ref);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !width || !height) return;

    // Keep roughly a thousand tiles, independently of display density.
    const cols = Math.max(1, Math.round(Math.sqrt(1000 * width / height)));
    const rows = Math.max(1, Math.round(1000 / cols));
    const screen = new PixelScreen(cols, rows);
    const tile = 12;
    canvas.width = cols * tile;
    canvas.height = rows * tile;
    const colors = Array.from(screen.bytes, (_, index) => {
      const band = ((index % cols) / cols + Math.floor(index / cols) / rows) / 2;
      return NOTE_COLORS[Math.floor(band * NOTE_COLORS.length)].hex;
    });
    let frame = 0;
    let previous = stageTime() - 0.1;
    const paint = () => {
      frame = requestAnimationFrame(paint);
      const time = stageTime();
      if (time - previous < 1 / 30) return;
      const dt = Math.min(time - previous, 0.1);
      if (signal === "mirror") {
        const picture = readCamera(cols, rows);
        if (picture) mirrorFrame(picture, cols, rows, screen.feed);
      } else if (signal === "draw" && (stage.pointer.present || stage.pointer.lastMove > previous)) {
        // A quick tap can start and finish between two frames.
        const { x, y } = stage.pointer;
        screen.stamp(((x + 1) * cols) / 2, ((1 - y) * rows) / 2, 2);
      }
      previous = time;
      const now = new Date();
      screen.step(dt, signal, { time, hours: now.getHours(), minutes: now.getMinutes(), seconds: now.getSeconds() });
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const index = row * cols + col;
          ctx.fillStyle = colors[index];
          ctx.globalAlpha = 0.13 + (screen.bytes[index] / 255) * 0.87;
          ctx.fillRect(col * tile, row * tile, tile - 1, tile - 1);
        }
      }
    };
    paint();
    return () => cancelAnimationFrame(frame);
  }, [width, height, signal]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full bg-wall" />;
}
