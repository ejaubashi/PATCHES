"use client";

import Link from "next/link";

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
      <div className="flex items-center gap-2 sm:gap-4">
        <Link href="/city/" className="chip pointer-events-auto rotate-2" style={noteVars("green")}>
          <svg width="17" height="16" viewBox="0 0 18 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
            <path d="M1 15h16M2 14V6h4v8m0-8V3h6v11m0-7h4v7M9 3V0" />
          </svg>
          <span className="hidden sm:inline">Explore the city</span>
          <span className="sm:hidden">City</span>
        </Link>
        <Link href="/letter/" className="chip pointer-events-auto -rotate-2" style={noteVars("cyan")}>
          <svg width="17" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <rect x="1" y="1" width="16" height="12" rx="1" />
            <path d="m1 2 8 6 8-6" />
          </svg>
          <span className="hidden sm:inline">Send a letter</span>
          <span className="sm:hidden">Letters</span>
        </Link>
        <button type="button" className="chip pointer-events-auto rotate-2" style={noteVars("pink")} onClick={startNote}>
          <span className="hidden sm:inline">Stick a note</span>
          <span className="sm:hidden">Board</span>
          <span aria-hidden>↓</span>
        </button>
      </div>
    </header>
  );
}
