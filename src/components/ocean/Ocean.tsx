"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent, type RefObject } from "react";

import { Icon } from "@/components/letter/Details";
import { NOTE_LIMIT, type Phase } from "@/domain/ocean";
import { useMediaQuery } from "@/hooks/useMediaQuery";

import { Scene } from "./Scene";
import { useOceanSound } from "./useOceanSound";
import styles from "./ocean.module.css";

function BoatIcon() {
  return (
    <svg aria-hidden width="23" height="22" viewBox="0 0 24 22" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="m1 9 11 4 11-4-5 8H6zM5 10l7-7 7 7M12 3v10m0 0-5 4" />
    </svg>
  );
}

function Note({ draft, fold, cancel }: {
  draft: RefObject<string>; fold: (words: string) => void; cancel: () => void;
}) {
  const [length, setLength] = useState(0);
  const [empty, setEmpty] = useState(true);
  const editor = useRef<HTMLFormElement>(null);
  const attach = useCallback((field: HTMLTextAreaElement | null) => {
    if (!field) return;
    field.value = draft.current;
    setLength(field.value.length);
    setEmpty(!field.value.trim());
    field.focus({ preventScroll: true });
    field.setSelectionRange(field.value.length, field.value.length);
    return () => { field.value = ""; };
  }, [draft]);

  // Mobile keyboards often shrink only the visual viewport, leaving 100dvh
  // unchanged. Keep both the writing area and the fold button above the keys.
  useEffect(() => {
    const viewport = window.visualViewport;
    const form = editor.current;
    if (!viewport || !form) return;
    const fit = () => {
      const keyboard = viewport.scale === 1 && window.innerHeight - viewport.height > 100;
      form.toggleAttribute("data-keyboard", keyboard);
      if (keyboard) {
        form.style.setProperty("--visible", viewport.height + "px");
        form.style.setProperty("--offset", viewport.offsetTop + "px");
      }
    };
    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
    };
  }, []);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const words = e.currentTarget.querySelector("textarea")!.value;
    if (words.trim()) fold(words);
  }
  return (
    <form ref={editor} className={styles.editor} onSubmit={submit} autoComplete="off">
      <label className={styles.paper}>
        <span className={styles.dateline}><BoatIcon /> Things unsaid <i /></span>
        <textarea ref={attach} maxLength={NOTE_LIMIT} required
          aria-label="Your note" placeholder="I’ve been carrying…" dir="auto"
          autoComplete="off" autoCorrect="off" spellCheck={false} data-gramm="false"
          onChange={e => {
            setLength(e.target.value.length);
            setEmpty(!e.target.value.trim());
          }} />
        <span className={styles.counter}>{length} / {NOTE_LIMIT}</span>
      </label>
      <div className={styles.row}>
        <button type="button" className={styles.secondary} onClick={cancel}>Cancel</button>
        <button type="submit" className={styles.primary} disabled={empty}>Fold into a boat <BoatIcon /></button>
      </div>
    </form>
  );
}

export function Ocean() {
  const [phase, setPhase] = useState<Phase>("shore");
  const progress = useRef(0);
  const draft = useRef("");
  const heading = useRef<HTMLHeadingElement>(null);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const sound = useOceanSound(phase, progress);
  const writing = phase === "write";
  const busy = phase === "fold" || phase === "sail";

  useEffect(() => {
    const forget = () => {
      draft.current = "";
      setPhase("shore");
    };
    window.addEventListener("pagehide", forget);
    return () => {
      draft.current = "";
      window.removeEventListener("pagehide", forget);
    };
  }, []);

  useEffect(() => {
    if (phase === "ready" || phase === "dawn") heading.current?.focus({ preventScroll: true });
  }, [phase]);

  function release() {
    // No storage, URL, requests, or playback copy. Forget the words before
    // starting the animation, even if the viewer skips it immediately.
    draft.current = "";
    setPhase(reduced ? "dawn" : "sail");
  }

  return (
    <main className={styles.ocean} data-phase={phase}>
      <Scene phase={phase} reduced={reduced} progress={progress} change={setPhase} />
      <header className={styles.header}>
        <Link className={styles.logo} href="/" aria-label="Patches, back to the wall"><span aria-hidden />PATCHES</Link>
        <div className={styles.row}>
          {sound.available && (
            <button type="button" className={styles.sound} aria-label="Ocean sound" aria-pressed={sound.enabled}
              onClick={sound.toggle} title={sound.enabled ? "Mute ocean sound" : "Turn on ocean sound"}>
              <Icon name={sound.enabled ? "audio" : "quiet"} />
              <span>{sound.enabled ? "Sound on" : "Sound off"}</span>
            </button>
          )}
          {phase === "sail" && (
            <button type="button" className={styles.skip} onClick={() => setPhase("dawn")}>
              Skip to sunrise <Icon name="right" size={16} />
            </button>
          )}
        </div>
      </header>
      <div className={styles.title} aria-live="polite">
        {busy ? <p className="sr-only">{phase === "fold" ? "Folding the paper." : "Your words are gone. The boat is sailing toward sunrise."}</p> : (
          <h1 key={phase} tabIndex={-1} ref={heading}>
            {phase === "shore" && <>The Ocean of <em>Things Unsaid</em></>}
            {writing && <>What have you been <em>carrying?</em></>}
            {phase === "ready" && <>Ready to <em>let go?</em></>}
            {phase === "dawn" && <>A new <em>morning.</em></>}
          </h1>
        )}
        {phase === "shore" && <p>What have you been carrying for too long?</p>}
        {phase === "ready" && <p>Releasing the boat erases your words.</p>}
        {phase === "dawn" && <p>Your note is gone.</p>}
      </div>
      {writing && <Note draft={draft}
        cancel={() => setPhase(draft.current ? "ready" : "shore")}
        fold={words => { draft.current = words; setPhase(reduced ? "ready" : "fold"); }} />}
      {!writing && !busy && (
        <footer className={styles.dock} key={phase}>
          {phase === "ready" ? (
            <div className={styles.row}>
              <button type="button" className={styles.secondary} onClick={() => setPhase("write")}><Icon name="pen" size={16} /> Edit</button>
              <button type="button" className={styles.primary} onClick={release}>Let it go <Icon name="next" /></button>
            </div>
          ) : (
            <>
              <button type="button" className={styles.primary} onClick={() => setPhase("write")}>
                <Icon name="pen" size={18} /> {phase === "dawn" ? "Write another" : "Write a note"}
              </button>
              {phase === "shore" ? (
                <p>Your words are never sent or saved.</p>
              ) : (
                <Link href="/">Back to the wall <Icon name="next" size={16} /></Link>
              )}
            </>
          )}
        </footer>
      )}
    </main>
  );
}
