"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { noteVars } from "@/components/note/Note";
import { scrollToId } from "@/lib/scroll";

import styles from "./header.module.css";

const COMPOSER_ID = "note-text";

const chapters = [
  {
    href: "/ocean/", color: "violet", tilt: -1.5, name: "Ocean", action: "Visit the ocean", purpose: "Let something go",
    icon: (
      <>
        <circle cx="5.5" cy="6" r="2.25" />
        <path d="M2 16c3-1 4-9 12-9 3 0 6 2 7 5-5-3-8-1-8 2 0 2 2 3 4 3 2 0 3-1 5-1M2 20c4-3 6 2 10 0s6 2 10 0" />
      </>
    ),
  },
  {
    href: "/city/", color: "green", tilt: 2, name: "City", action: "Explore the city", purpose: "Remember something",
    icon: <path d="M2 21h20M3 21V10h5v11m0-11V5h8v16m0-10h5v10M12 5V2m0 7v1m0 4v1" />,
  },
  {
    href: "/letter/", color: "cyan", tilt: -2, name: "Letters", action: "Send a letter", purpose: "Tell someone something",
    icon: <path d="M2 5h20v14H2zM2 6l10 8L22 6M2 19l7-7m6 0 7 7" />,
  },
] as const;

function ChapterLinks() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
      }
    }
    const wide = window.matchMedia("(min-width: 32rem)");
    const close = () => setOpen(false);
    wide.addEventListener("change", close);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      wide.removeEventListener("change", close);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <nav ref={menu} aria-label="Explore Patches">
      <button ref={trigger} type="button" className={`chip pointer-events-auto rotate-2 ${styles.explore}`}
        style={noteVars("orange")} aria-expanded={open} aria-controls="chapter-links" onClick={() => setOpen(!open)}>
        <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor"
          strokeWidth="1.7" strokeLinejoin="round" aria-hidden>
          <path d="M5 5h13v9l-4 4H5zM14 18v-4h4M2 14V2h12" />
        </svg>
        Explore
        <svg width="11" height="7" viewBox="0 0 12 7" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="m1 1 5 5 5-5" />
        </svg>
      </button>
      <div id="chapter-links" className={styles.links} data-lenis-prevent={open || undefined}>
        {chapters.map(({ href, color, tilt, name, action, purpose, icon }) => (
          <Link key={href} href={href} className={`pointer-events-auto ${styles.chapter}`} style={noteVars(color, tilt)}
            onNavigate={() => setOpen(false)}>
            <span className={`chip note-paper ${styles.paper}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {icon}
              </svg>
              <span className="hidden min-[56rem]:inline">{action}</span>
              <span className={`min-[56rem]:hidden ${styles.name}`}>{name}</span>
              <span className={`type-hand ${styles.purpose}`}>{purpose}</span>
            </span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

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
        <ChapterLinks />
        <button type="button" className="chip pointer-events-auto rotate-2" style={noteVars("pink")} onClick={startNote}>
          <span className="hidden min-[56rem]:inline">Stick a note</span>
          <span className="min-[56rem]:hidden">Board</span>
          <span aria-hidden>↓</span>
        </button>
      </div>
    </header>
  );
}
