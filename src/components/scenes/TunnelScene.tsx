"use client";

import { Note } from "@/components/note/Note";
import type { NoteColorId } from "@/domain/palette";
import { cn } from "@/lib/cn";
import { useUiStore } from "@/state/ui";

const BEATS: readonly { text: string; color: NoteColorId; tilt: number; position: string }[] = [
  { text: "Write it down.", color: "yellow", tilt: -4, position: "left-[5%] top-[15%]" },
  { text: "Stick it up.", color: "cyan", tilt: 3, position: "right-[8%] top-[21%]" },
  { text: "Peel it off.", color: "pink", tilt: 2, position: "left-[9%] bottom-[13%]" },
  { text: "Start again.", color: "green", tilt: -3, position: "right-[5%] bottom-[17%]" },
];

export function TunnelScene() {
  const active = useUiStore((state) => state.scene === 2);
  const step = useUiStore((state) => state.tunnelStep);

  return (
    <section id="tunnel" data-scene aria-labelledby="tunnel-title" className="relative h-[320svh] md:h-[420svh]">
      <div className="sticky top-0 h-svh">
        <h2 id="tunnel-title" className="sr-only">
          Ideas move in loops
        </h2>
        {BEATS.map((beat, index) => (
          <Note
            key={beat.text}
            color={beat.color}
            tilt={beat.tilt}
            stuck={active && step > index}
            pull
            className={cn("absolute w-[min(16rem,39vw,27svh)]", beat.position)}
            paperClassName="flex aspect-square flex-col justify-between p-3 md:p-6"
          >
            <p className="type-label">N°003.{index + 1}</p>
            <p className="type-poster text-poster-sm">{beat.text}</p>
          </Note>
        ))}
      </div>
    </section>
  );
}
