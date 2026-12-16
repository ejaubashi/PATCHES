"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { Icon } from "@/components/letter/Details";
import { useLetterSound } from "@/components/letter/useLetterSound";
import { nearestVacancy, sameMemory, STORIES, WINDOWS } from "@/domain/city";
import { decodeMemory, type Memory } from "@/domain/memory";

import { Compose, Dialog, Library, Reader } from "./Panels";
import { Horizon, Street, type StreetView } from "./Street";
import { useMemories } from "./useMemories";
import styles from "./city.module.css";

type View = { kind: "write"; slot: number } | { kind: "library" } |
  { kind: "read"; memory: Memory; shared?: boolean };

export function City() {
  const { mine, save, remove, temporary } = useMemories();
  const [view, setView] = useState<View | null>(null);
  const [notice, setNotice] = useState("");
  const [recent, setRecent] = useState<Memory | null>(null);
  const street = useRef<StreetView>(null);
  const sound = useLetterSound("city", !!recent || view?.kind === "read");
  const lights = useMemo(() => new Map([...STORIES, ...mine].map(m => [m.slot, m])), [mine]);
  const shared = view?.kind === "read" && view.shared ? view.memory : null;
  const visible = useMemo(() => shared ? new Map(lights).set(shared.slot, shared) : lights, [lights, shared]);

  useEffect(() => {
    const visit = () => {
      const hash = window.location.hash;
      if (!hash) return;
      const memory = decodeMemory(hash);
      setRecent(null);
      if (memory) {
        setNotice("");
        street.current?.goTo(memory.slot);
        setView({ kind: "read", memory, shared: true });
      } else {
        setView(null);
        setNotice("That window link is incomplete. Ask for the full link.");
      }
    };
    const first = requestAnimationFrame(visit);
    window.addEventListener("hashchange", visit);
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("hashchange", visit);
    };
  }, []);

  function open(next: View | null) {
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    setRecent(null);
    setNotice("");
    setView(next);
    if (next?.kind === "read") street.current?.goTo(next.memory.slot);
  }

  function choose(slot: number) {
    const memory = lights.get(slot);
    open(memory ? { kind: "read", memory } : { kind: "write", slot });
  }

  function write() {
    const slot = nearestVacancy(lights, street.current?.center() ?? 900);
    if (slot !== null) return choose(slot);
    open({ kind: "library" });
    setNotice("All windows are lit. Remove a saved memory to make space.");
  }

  function light(memory: Memory) {
    const { x, y } = WINDOWS[memory.slot];
    const slot = nearestVacancy(lights, x, y);
    if (slot === null) return setNotice("Every window is lit. Remove a saved memory to make space.");
    const placed = { ...memory, slot };
    if (!save(placed)) return setNotice("That window just lit up. Please try again.");
    open(null);
    street.current?.goTo(slot);
    setRecent(placed);
  }

  function nextStory() {
    if (view?.kind !== "read") return;
    const sequence = Array.from(lights.keys()).sort((a, b) => a - b);
    choose(sequence.find(slot => slot > view.memory.slot) ?? sequence[0]);
  }

  const warning = temporary ? "Storage is unavailable. Changes last until you reload." : "";
  return (
    <main className={styles.city}>
      <Horizon />
      <header className={styles.header}>
        <Link href="/" className={styles.logo} aria-label="Patches, back to the wall"><span aria-hidden />PATCHES</Link>
        <div className={styles.actions}>
          {sound.available && (
            <button type="button" className={styles.round} aria-pressed={sound.enabled} aria-label="Ambient sound"
              title={sound.enabled ? "Mute sound" : "Turn on sound"} onClick={sound.toggle}>
              <Icon name={sound.enabled ? "audio" : "quiet"} />
            </button>
          )}
          <button type="button" className={styles.secondary} onClick={() => open({ kind: "library" })}>
            <Icon name="city" /> My windows{mine.length > 0 && <span className={styles.number}>{mine.length}</span>}
          </button>
        </div>
      </header>
      <div className={styles.title}>
        <h1>The City That <em>Never Forgets</em></h1>
        <p>Every glowing window holds a memory. <span>Tap one to read.</span></p>
      </div>
      <div aria-hidden className={styles.comet} />
      <Street ref={street} lights={visible} choose={choose} highlight={recent?.slot} />
      <div className={styles.dock}>
        {recent ? (
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={() => choose(recent.slot)}>
              <Icon name="check" /> View my memory
            </button>
            <button type="button" className={styles.secondary} onClick={() => open(null)}>Done</button>
          </div>
        ) : (
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={write}>
              <span aria-hidden>✦</span> Light a window
            </button>
            <button type="button" className={styles.secondary} onClick={() => {
              const all = Array.from(lights.keys());
              choose(all[Math.floor(Math.random() * all.length)]);
            }}>
              Wander <Icon name="next" size={17} />
            </button>
          </div>
        )}
        <span className={styles.status} role="status">{!view && (notice || warning ||
          (recent ? "Your window is lit. Saved in this browser." : ""))}</span>
      </div>

      {view && (
        <Dialog close={() => open(null)} key={view.kind === "read" ? JSON.stringify(view.memory) : view.kind}>
          {view.kind === "write" && <Compose slot={view.slot} onSave={light} temporary={temporary} />}
          {view.kind === "library" && <Library items={mine} choose={choose} write={write} />}
          {view.kind === "read" && (
            <Reader memory={view.memory} shared={!!shared} next={nextStory}
              saved={mine.find(item => sameMemory(view.memory, item) && (shared || item.slot === view.memory.slot))}
              onSave={light} onRemove={item => {
                remove(item);
                open(null);
                setNotice("Removed from this browser.");
              }} />
          )}
          {(notice || warning) && <p className={styles.warning} role="alert">{notice || warning}</p>}
        </Dialog>
      )}
    </main>
  );
}
