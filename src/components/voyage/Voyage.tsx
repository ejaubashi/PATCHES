import { useLayoutEffect, useRef, useState } from "react";

import { Delivery } from "@/components/letter/Delivery";
import { Icon } from "@/components/letter/Details";
import type { useLetterSound } from "@/components/letter/useLetterSound";
import { noteVars } from "@/components/note/Note";
import { encodePostcard, POSTCARD_LIMIT } from "@/domain/postcard";
import { useMediaQuery } from "@/hooks/useMediaQuery";

import { Stamp, type Frame } from "./Stamp";
import styles from "./voyage.module.css";

type Props = {
  onClose: () => void;
  received?: string;
  paper: boolean;
  sound: ReturnType<typeof useLetterSound>;
};

type Mode = "create" | "edit" | "preview" | "read";

export function Voyage({ onClose, received, paper, sound }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const start = reduce ? "canal" : "sail";
  const [step, setFrame] = useState<Frame>(received === undefined ? start : "stamp");
  const [mode, setMode] = useState<Mode>(received === undefined ? "create" : "read");
  const [watched, setWatched] = useState(false);
  const [draft, setDraft] = useState("");
  const message = mode === "read" ? received : draft.trim();
  const frame = reduce && step === "sail" ? "canal" : step;
  const playing = frame !== "stamp";

  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  useLayoutEffect(() => {
    const node = dialog.current!;
    node.scrollTop = 0;
    const target = playing ? "[data-advance]" : mode === "edit" ? "textarea" : "h2";
    node.querySelector<HTMLElement>(target)?.focus({ preventScroll: mode !== "edit" || playing });
  }, [playing, mode]);

  function land() {
    setFrame("stamp");
    setWatched(true);
    sound.stamp();
  }

  return (
    <dialog ref={dialog} onCancel={onClose} aria-label="Lost & Found, No. 87" className={styles.dialog}
      style={noteVars("yellow")} data-playing={playing} data-mode={mode}>
      <div className={styles.page}>
        <div className={styles.toolbar}>
          <button type="button" onClick={onClose}>
            <Icon name="back" /> {received === undefined ? "Back to Sam" : "Explore the city"}
          </button>
          {sound.available && (
            <button type="button" aria-pressed={sound.enabled} aria-label="Ambient sound" onClick={sound.toggle}>
              <Icon name={sound.enabled ? "audio" : "quiet"} /> Sound {sound.enabled ? "on" : "off"}
            </button>
          )}
        </div>

        <div className={styles.content} inert={playing}>
          <article className={styles.card}>
            <div className={styles.edition}>
              <span>Lost &amp; Found</span>
              <span aria-hidden>✦</span>
              <span>No. 87</span>
            </div>
            <h2 tabIndex={-1}>An ocean <em>for you.</em></h2>
            <Stamp paper={paper} frame={frame}
              firstVisit={!watched && !playing} onPlay={() => setFrame(start)} onLand={land} />
            {mode === "edit" ? (
              <label className={styles.editor}>
                <span>Add a line (optional)</span>
                <span aria-hidden>{draft.length} / {POSTCARD_LIMIT}</span>
                <textarea dir="auto" rows={3} value={draft} maxLength={POSTCARD_LIMIT}
                  placeholder="I saw this and thought of you…" onChange={event => setDraft(event.target.value)} />
              </label>
            ) : message && <p className={styles.message} dir="auto">{message}</p>}
          </article>

          <div className={styles.controls}>
            {mode === "preview" ? (
              <>
                <Delivery art={{ kind: "stamp" }} paper={paper} hash={encodePostcard(draft)} styles={styles}
                  title="An ocean for you · PATCHES"
                  caption={message ? "Anyone with the link can see this scene and your message." :
                    "Anyone with the link can open this scene. No message is attached."} />
                <button type="button" className={styles.change} onClick={() => setMode("edit")}>
                  <Icon name="pen" size={16} /> {message ? "Edit message" : "Add a line"}
                </button>
              </>
            ) : (
              <div className={styles.actions}>
                {mode === "create" && <>
                  <button type="button" className={styles.secondary} onClick={() => setMode("edit")}>
                    <Icon name="pen" /> Add a line
                  </button>
                  <button type="button" className={styles.primary} onClick={() => setMode("preview")}>
                    Send this scene <Icon name="send" />
                  </button>
                </>}
                {mode === "edit" && (
                  <button type="button" className={styles.primary} onClick={() => setMode("preview")}>
                    Preview postcard <Icon name="next" />
                  </button>
                )}
                {mode === "read" && <>
                  <a className={styles.secondary} href="#87">Sam’s story</a>
                  <button type="button" className={styles.primary} onClick={() => setMode("edit")}>
                    Make your own <Icon name="pen" />
                  </button>
                </>}
              </div>
            )}
            {mode === "create" && <p className={styles.help}>Share the crossing with or without a message.</p>}
          </div>
        </div>

        {playing && (
          <div className={styles.navigation}>
            <span className={styles.sceneLabel} role="status">
              {frame !== "sail" ? (frame === "sea" ? "Sunrise at sea" : "The hotel canal") : "Lost & Found · No. 87"}
              <span className="sr-only">Sam’s paper boat sails from the hotel to the sea at sunrise.</span>
            </span>
            <button type="button" data-advance onClick={() => {
              if (frame === "canal") setFrame("sea");
              else land();
            }}>
              {frame !== "sail" ? (frame === "sea" ? "See stamp" : "Next") : "Skip"} <Icon name="next" />
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
