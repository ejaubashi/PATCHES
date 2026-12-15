"use client";

import { noteVars } from "@/components/note/Note";
import { scrollToId } from "@/lib/scroll";

const COMPOSER_ID = "note-text";

export function Header() {
  const startNote = () => {
    if (window.matchMedia("(pointer: coarse)").matches) {
      // iOS only opens the keyboard while the tap is still being handled.
      const composer = document.getElementById(COMPOSER_ID);
      composer?.scrollIntoView({ block: "start" });
      composer?.focus({ preventScroll: true });
      return;
    }
    scrollToId("board");
    // Focus once the scroll has had time to arrive, without yanking the page.
    window.setTimeout(() => document.getElementById(COMPOSER_ID)?.focus({ preventScroll: true }), 1700);
  };

  return (
    <header className="site-header pointer-events-none fixed inset-x-0 top-0 z-40 flex items-start justify-between p-4 md:p-6">
      <button
        type="button"
        className="chip pointer-events-auto -rotate-2"
        style={noteVars("yellow")}
        onClick={() => scrollToId("hero")}
      >
        <span aria-hidden className="size-2.5 bg-ink" />
        Patches
      </button>
      <button type="button" className="chip pointer-events-auto rotate-2" style={noteVars("pink")} onClick={startNote}>
        Stick a note
        <span aria-hidden>↓</span>
      </button>
    </header>
  );
}
