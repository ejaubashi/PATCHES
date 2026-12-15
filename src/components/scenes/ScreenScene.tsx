"use client";

import { useEffect, useState } from "react";

import { Note } from "@/components/note/Note";
import { SIGNAL_IDS, SIGNAL_LABELS, type SignalId } from "@/domain/screen/signals";
import { useUiStore } from "@/state/ui";
import { startCamera, stopCamera } from "@/wall/camera";

const HINTS: Record<SignalId, string> = {
  wave: "Slow interference, on a loop.",
  rain: "Every column falls at its own pace.",
  clock: "Your local time, one note per pixel.",
  draw: "Move across the wall to paint with light.",
  mirror: "Your camera, one note per pixel. It never leaves this page.",
};

export function ScreenScene() {
  const active = useUiStore((state) => state.scene === 1);
  const signal = useUiStore((state) => state.signal);
  const setSignal = useUiStore((state) => state.setSignal);
  const [cameraFailed, setCameraFailed] = useState(false);

  // The camera runs only while the mirror is on screen, and is released the moment it is not.
  const mirroring = active && signal === "mirror";
  useEffect(() => {
    if (!mirroring) return;
    let current = true;
    startCamera().catch(() => {
      if (!current) return;
      setCameraFailed(true);
      setSignal("wave");
    });
    return () => {
      current = false;
      stopCamera();
    };
  }, [mirroring, setSignal]);

  const choose = (id: SignalId) => {
    setCameraFailed(false);
    setSignal(id);
  };

  return (
    <section id="screen" data-scene aria-labelledby="screen-title" className="relative h-[260svh]">
      <div className="sticky top-0 flex h-svh items-end p-5 pb-7 md:p-10">
        <Note color="pink" tilt={-2} stuck={active} className="w-[min(23rem,100%)]" paperClassName="p-5 pb-7 md:p-7 md:pb-9">
          <p className="type-label">N°002 / Signal</p>
          <h2 id="screen-title" className="type-poster mt-3 text-poster-sm">
            The wall is a screen.
          </h2>
          <p className="type-hand mt-3 text-hand">Every note is a pixel. Pick what it plays.</p>
          <div role="radiogroup" aria-label="Signal" className="mt-4 flex flex-wrap gap-2">
            {SIGNAL_IDS.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={signal === id}
                className="chip-ink"
                onClick={() => choose(id)}
              >
                {SIGNAL_LABELS[id]}
              </button>
            ))}
          </div>
          <p className="type-label mt-4 opacity-70" aria-live="polite">
            {cameraFailed ? "No camera available, or permission was declined." : HINTS[signal]}
          </p>
        </Note>
      </div>
    </section>
  );
}
