"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { ChapterLinks, type Chapter } from "./ChapterLinks";
import { setPaper } from "./usePaper";
import styles from "./sceneHeader.module.css";

type Props = {
  current: Chapter;
  paper: boolean;
  sound: { available: boolean; enabled: boolean; toggle: () => void };
  children: ReactNode;
};

export function SceneHeader({ current, paper, sound, children }: Props) {
  const change = paper ? "Switch to Color" : "Switch to Paper";
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo} aria-label="Patches, back to the wall" title="Back to the wall">
        <span aria-hidden>P</span><strong>PATCHES</strong>
      </Link>
      <ChapterLinks current={current} />
      <div className={styles.tools}>
        <div className={styles.appearance} role="group" aria-label="Scene style">
          <button type="button" aria-pressed={paper} onClick={() => setPaper(true)}>
            <i aria-hidden className={styles.mono} />Paper
          </button>
          <button type="button" aria-pressed={!paper} onClick={() => setPaper(false)}>
            <i aria-hidden className={styles.color} />Color
          </button>
        </div>
        <button className={styles.flip} type="button" aria-label={change} title={change}
          onClick={() => setPaper(!paper)}>
          <i className={paper ? styles.color : styles.mono} aria-hidden />
        </button>
        {sound.available && (
          <button type="button" className={styles.audio} aria-pressed={sound.enabled}
            aria-label={current === "Ocean" ? "Ocean sound" : "Ambient sound"}
            title={sound.enabled ? "Mute sound" : "Turn on sound"} onClick={sound.toggle}>
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9h4l5-4v14l-5-4H3z" />
              <path d={sound.enabled ? "M16 8q4 4 0 8m3-11q7 7 0 14" : "m16 10 5 5m0-5-5 5"} />
            </svg>
          </button>
        )}
        <div className={styles.action}>{children}</div>
      </div>
    </header>
  );
}
