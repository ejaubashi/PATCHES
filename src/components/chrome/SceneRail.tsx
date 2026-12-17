"use client";

import { noteVars } from "@/components/note/Note";
import type { NoteColorId } from "@/domain/palette";
import { scrollToId } from "@/lib/scroll";
import { SCENES, useUiStore } from "@/state/ui";

const COLORS: readonly NoteColorId[] = ["yellow", "pink", "cyan", "orange"];

export function SceneRail() {
  const scene = useUiStore((state) => state.scene);

  return (
    <nav aria-label="Scenes" className="scene-rail fixed right-0 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-0.5 md:flex">
      {SCENES.map((entry, index) => (
        <button
          key={entry.id}
          type="button"
          className="rail-dot"
          style={noteVars(COLORS[index])}
          aria-current={index === scene ? "step" : undefined}
          aria-label={entry.label}
          onClick={() => scrollToId(entry.id)}
        >
          <span aria-hidden className="rail-label type-label">
            {String(index + 1).padStart(2, "0")} {entry.label}
          </span>
        </button>
      ))}
    </nav>
  );
}
