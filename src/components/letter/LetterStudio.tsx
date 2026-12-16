"use client";

import { animate } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent } from "react";

import { decodeLetter, encodeLetter, type Letter } from "@/domain/letter";

import { Icon } from "./Details";
import { Paper } from "./Paper";
import { useLetterSound } from "./useLetterSound";
import { World } from "./World";
import styles from "./letter.module.css";

const empty: Letter = { message: "", from: "", to: "", world: "city", color: "yellow" };
const sample: Letter = {
  ...empty, to: "Nina", from: "Luca",
  message: "I miss those nights on your balcony. Two cups of tea, the last bus going by, and us still talking when the lights came on across the street.",
};
const settings = { city: "Rooftops", coast: "Lighthouse", forest: "Pine woods" };
const worlds = Object.keys(settings) as Letter["world"][];
type Mode = "write" | "preview" | "read" | "example";

function subscribe(update: () => void) {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

function Delivery({ letter }: { letter: Letter }) {
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  const url = new URL(window.location.pathname, window.location.origin);
  url.hash = encodeLetter(letter);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url.href);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  async function share() {
    try {
      await navigator.share({ title: "A letter for you · PATCHES", url: url.href });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setStatus("manual");
    }
  }

  return (
    <>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={copy}>
          <Icon name={status === "copied" ? "check" : "link"} />
          <span aria-live="polite">{status === "copied" ? "Link copied" : "Copy link"}</span>
        </button>
        {typeof navigator.share === "function" && (
          <button type="button" className={styles.secondary} onClick={share}>Share <Icon name="send" /></button>
        )}
      </div>
      {status === "manual" && (
        <label className={styles.manual}>
          Select the link to copy it
          <input readOnly value={url.href} onFocus={(event) => event.target.select()} />
        </label>
      )}
      <p className={styles.help}>Anyone with the link can read your letter.</p>
    </>
  );
}

function Studio({ initial, invalid }: { initial: Letter | null; invalid: boolean }) {
  const [draft, setDraft] = useState(initial ?? empty);
  const [mode, setMode] = useState<Mode>(initial ? "read" : "write");
  const [progress, setProgress] = useState(0);
  const [warning, setWarning] = useState(invalid ? "This link is incomplete. Ask the sender for the full link." : "");
  const animation = useRef<ReturnType<typeof animate> | null>(null);
  const editing = mode === "write";
  const opened = progress === 100;
  const letter = mode === "example" ? sample : draft;
  const { world } = letter;
  const sound = useLetterSound(world, opened);
  function change(patch: Partial<Letter>) {
    if (patch.message?.trim()) setWarning("");
    setDraft((old) => ({ ...old, ...patch }));
  }

  useEffect(() => () => animation.current?.stop(), []);

  function switchMode(next: Mode) {
    animation.current?.stop();
    setProgress(0);
    setWarning("");
    setMode(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.message.trim()) {
      setWarning("Write a few words before previewing.");
      event.currentTarget.querySelector("textarea")?.focus();
      return;
    }
    change({ message: draft.message.trim(), to: draft.to.trim(), from: draft.from.trim() });
    switchMode("preview");
  }

  function compose(reply: boolean) {
    window.history.replaceState(null, "", window.location.pathname);
    setDraft(reply ? { ...empty, world, color: letter.color, to: letter.from, from: letter.to } : empty);
    switchMode("write");
  }

  function illuminate(value: number) {
    animation.current?.stop();
    setProgress(value >= 94 ? 100 : Math.max(0, value));
  }

  function reveal() {
    animation.current?.stop();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setProgress(100);
    animation.current = animate(progress, 100, {
      duration: 1.65 * (1 - progress / 100), ease: "easeInOut", onUpdate: setProgress,
    });
  }

  function step(direction: number) {
    const index = (worlds.indexOf(world) + direction + worlds.length) % worlds.length;
    change({ world: worlds[index] });
  }

  const returning = mode === "example" || mode === "preview";
  return (
    <main className={styles.studio} data-world={world} data-editing={editing}
      data-preview={mode === "preview"} data-waiting={!editing && progress === 0}
      style={{ "--reveal": editing ? 1 : progress / 100 } as CSSProperties}>
      <World world={world} />
      <header className={styles.header}>
        <Link href="/" className={styles.logo} aria-label="Patches, back to the wall">
          <span aria-hidden />PATCHES
        </Link>
        <div className={styles.nav}>
          {sound.available && (
            <button type="button" className={styles.round} aria-pressed={sound.enabled}
              aria-label="Ambient sound" title={sound.enabled ? "Mute sound" : "Turn on sound"} onClick={sound.toggle}>
              <Icon name={sound.enabled ? "audio" : "quiet"} />
            </button>
          )}
          {editing && <button type="button" onClick={() => switchMode("example")}>Open example <Icon name="send" size={16} /></button>}
          {returning && (
            <button type="button" onClick={() => switchMode("write")}>
              <Icon name="pen" size={15} />{mode === "preview" ? "Edit letter" : "Write yours"}
            </button>
          )}
          {mode === "read" && (
            <button type="button" onClick={() => compose(false)}>Write a letter <Icon name="pen" size={15} /></button>
          )}
        </div>
      </header>

      <form className={styles.stage} onSubmit={preview} noValidate>
        <div className={styles.title}>
          <h1>{editing ? <>The Note <em>Underneath</em></> : <>A letter <em>for you</em></>}</h1>
          <p aria-live="polite">
            {editing ? "Write a letter that appears in the light."
              : opened ? settings[world] + "  ·  PATCHES"
              : mode === "preview" ? "Reveal your letter to get its share link."
              : "Slide the light across the paper to read."}
          </p>
        </div>
        <Paper editing={editing} opened={opened} change={change} letter={letter} illuminate={illuminate} />
        <div className={styles.controls}>
          {editing ? (
            <>
              <div className={styles.actions}>
                <div className={styles.picker} role="group" aria-label="Scenery">
                  <button type="button" aria-label="Previous scene" onClick={() => step(-1)}><Icon name="left" /></button>
                  <span aria-live="polite"><Icon name={world} size={19} />{settings[world]}</span>
                  <button type="button" aria-label="Next scene" onClick={() => step(1)}><Icon name="right" /></button>
                </div>
                <button className={styles.primary} type="submit">Preview <Icon name="next" /></button>
              </div>
              {warning && <p className={styles.help} role="alert">{warning}</p>}
            </>
          ) : !opened ? (
            <div className={styles.actions}>
              <div className={styles.slider}>
                <input type="range" min="0" max="100" step="1" value={Math.round(progress)}
                  aria-label="Move the light" onChange={(e) => illuminate(e.target.valueAsNumber)} />
              </div>
              <button type="button" className={styles.primary} onClick={reveal}>Reveal <Icon name="next" /></button>
            </div>
          ) : (
            <>
              {mode === "preview" ? <Delivery letter={letter} /> : (
                <button type="button" className={styles.primary} onClick={() => mode === "read" ? compose(true) : switchMode("write")}>
                  {mode === "read" ? "Write a reply" : "Write your own"} <Icon name="pen" />
                </button>
              )}
              <button type="button" className={styles.replay} onClick={() => switchMode(mode)}>
                <Icon name="replay" size={15} /> Replay
              </button>
            </>
          )}
        </div>
      </form>
    </main>
  );
}

export function LetterStudio() {
  // A static export has no access to the URL fragment until hydration.
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null);
  if (hash === null) return <main className={styles.studio} aria-busy="true" />;
  const initial = decodeLetter(hash);
  return <Studio key={hash} initial={initial} invalid={!!hash && !initial} />;
}
