"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { SceneHeader } from "@/components/chrome/SceneHeader";
import { usePaper } from "@/components/chrome/usePaper";
import { noteVars } from "@/components/note/Note";
import { Icon } from "@/components/letter/Details";
import { useLetterSound } from "@/components/letter/useLetterSound";
import { Voyage } from "@/components/voyage/Voyage";
import { nearestVacancy, sameMemory, STORIES, WINDOWS } from "@/domain/city";
import { decodeMemory, type Memory } from "@/domain/memory";
import { decodePostcard } from "@/domain/postcard";

import { BoatTicket, Compose, Dialog, Library, Reader } from "./Panels";
import { Horizon, Street, type StreetView } from "./Street";
import { useMemories } from "./useMemories";
import styles from "./city.module.css";

type View = { kind: "write"; slot: number } | { kind: "library" } |
  { kind: "voyage"; received?: string } |
  { kind: "read"; memory: Memory; shared?: boolean };

const sam = STORIES.find(story => story.slot === 86)!;
const eli = STORIES.find(story => story.slot === 40)!;
const storyLinks = new Map([["#87", sam], ["#41", eli]]);

export function City() {
  const paper = usePaper();
  const { mine, save, remove, temporary } = useMemories();
  const [view, setView] = useState<View | null>(null);
  const [notice, setNotice] = useState("");
  const [recent, setRecent] = useState<Memory | null>(null);
  const street = useRef<StreetView>(null);
  const sailing = view?.kind === "voyage";
  const sound = useLetterSound(sailing ? "coast" : "city", !!recent || view?.kind === "read" || sailing);
  const lights = useMemo(() => new Map([...STORIES, ...mine].map(m => [m.slot, m])), [mine]);
  const shared = view?.kind === "read" && view.shared ? view.memory : null;
  const visible = useMemo(() => shared ? new Map(lights).set(shared.slot, shared) : lights, [lights, shared]);

  useEffect(() => {
    const visit = () => {
      const hash = window.location.hash;
      setRecent(null);
      setNotice("");
      if (!hash) return setView(null);
      const received = decodePostcard(hash);
      if (received !== null) {
        street.current?.goTo(sam.slot);
        return setView({ kind: "voyage", received });
      }
      const memory = storyLinks.get(hash) ?? decodeMemory(hash);
      if (memory) {
        street.current?.goTo(memory.slot);
        setView({ kind: "read", memory, shared: true });
      } else {
        setView(null);
        setNotice(hash.startsWith("#p87") ? "That postcard link is incomplete. Ask for the full link." :
          "That window link is incomplete. Ask for the full link.");
      }
    };
    const first = window.location.hash ? requestAnimationFrame(visit) : 0;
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
    <main data-paper={paper} style={noteVars("green")} className={styles.city}>
      <Horizon paper={paper} />
      <SceneHeader current="City" paper={paper} sound={sound}>
        <button type="button" className={styles.library} aria-label={mine.length ? `My windows (${mine.length})` : "My windows"}
          title="My windows" onClick={() => open({ kind: "library" })}>
          <Icon name="city" /><span>My windows</span>
          {mine.length > 0 && <span className={styles.number}>{mine.length}</span>}
        </button>
      </SceneHeader>
      <div className={styles.title}>
        <h1>The City That <em>Never Forgets</em></h1>
        <p>Every glowing window holds a memory. <span>Tap one to read.</span></p>
        <div className={styles.discovery}>
          <BoatTicket onClick={() => open({ kind: "read", memory: sam })} />
        </div>
      </div>
      <div aria-hidden className={styles.comet} />
      <Street paper={paper} ref={street} lights={visible} choose={choose} highlight={recent?.slot} />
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

      {sailing ? (
        <Voyage key={view.received} paper={paper} sound={sound} received={view.received}
          onClose={() => open(view.received === undefined ? { kind: "read", memory: sam } : null)} />
      ) : view && (
        <Dialog close={() => open(null)} key={view.kind === "read" ? JSON.stringify(view.memory) : view.kind}>
          {view.kind === "write" && <Compose slot={view.slot} onSave={light} temporary={temporary} />}
          {view.kind === "library" && <Library items={mine} choose={choose} write={write} />}
          {view.kind === "read" && (
            <Reader memory={view.memory} shared={!!shared} next={nextStory}
              follow={view.memory.slot === sam.slot && sameMemory(view.memory, sam) ? () => setView({ kind: "voyage" }) : undefined}
              tickets={view.memory.slot === eli.slot && sameMemory(view.memory, eli)}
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
