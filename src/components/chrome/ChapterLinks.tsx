"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { noteVars } from "@/components/note/Note";

import styles from "./header.module.css";

export const ticketIcon = (
  <>
    <path d="M4 8 3 5l15-3 1 4M2 9h20v4a2 2 0 0 0 0 4v4H2v-4a2 2 0 0 0 0-4z" />
    <path d="M15 10v1m0 3v1m0 3v1M6 13h5m-5 4h3" />
  </>
);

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
  {
    href: "/tickets/", color: "pink", tilt: 2, name: "Tickets", action: "Two Tickets", purpose: "Make a journey together",
    icon: ticketIcon,
  },
] as const;

export type Chapter = (typeof chapters)[number]["name"];

export function ChapterLinks({ current }: { current?: Chapter }) {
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
    const wide = window.matchMedia(current ? "(min-width: 62rem) and (min-height: 36rem)" : "(min-width: 40rem)");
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
  }, [open, current]);

  return (
    <nav ref={menu} className={current ? styles.inside : styles.wall} aria-label="Explore Patches">
      <button ref={trigger} type="button" className={styles.explore}
        aria-label={current ? "Explore chapters" : "Explore"} aria-expanded={open}
        aria-controls="chapter-links" onClick={() => setOpen(!open)}>
        <span aria-hidden className={styles.stack} />
        <span>{current ?? "Explore"}</span>
        <svg width="11" height="7" viewBox="0 0 12 7" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="m1 1 5 5 5-5" />
        </svg>
      </button>
      <div id="chapter-links" className={styles.links} data-lenis-prevent={open || undefined}
        onClick={event => {
          if (event.target === event.currentTarget) setOpen(false);
        }}>
        {chapters.map(({ href, color, tilt, name, action, purpose, icon }) => (
          <Link key={href} href={href} className={styles.chapter} aria-current={current === name ? "page" : undefined} style={noteVars(color, tilt)}
            onClick={event => {
              if (current === name) {
                event.preventDefault();
                if (open) trigger.current?.focus({ preventScroll: true });
              }
              setOpen(false);
            }}>
            <span className={`note-paper ${styles.paper}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {icon}
              </svg>
              <span className={styles.action}>{action}</span>
              <span className={styles.name}>{name === "Tickets" ? action : name}</span>
              <span className={`type-hand ${styles.purpose}`}>{purpose}</span>
            </span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
