import { useRef, type PointerEvent } from "react";

import { noteVars } from "@/components/note/Note";
import { LETTER_LIMITS, type Letter } from "@/domain/letter";
import { NOTE_COLORS } from "@/domain/palette";

import { Icon, Stamp } from "./Details";
import styles from "./letter.module.css";

interface PaperProps {
  letter: Letter;
  change: (fields: Partial<Letter>) => void;
  editing: boolean;
  opened: boolean;
  illuminate: (value: number) => void;
}

export function Paper({ letter, change, editing, opened, illuminate }: PaperProps) {
  const pointer = useRef<number | null>(null);
  const sealed = !editing && !opened;
  function sweep(event: PointerEvent<HTMLDivElement>) {
    if (!sealed || pointer.current !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    illuminate((event.clientX - rect.x) / rect.width * 100);
  }
  return (
    <div className={styles.desk} data-color={letter.color} data-long={letter.message.split("\n").length > 8} style={noteVars(letter.color)}>
      {editing && (
        <div className={styles.tabs} role="group" aria-label="Paper color">
          {NOTE_COLORS.map((color) => (
            <button type="button" key={color.id} aria-label={color.label}
              aria-pressed={letter.color === color.id} onClick={() => change({ color: color.id })}
              style={noteVars(color.id)}>
              {letter.color === color.id && <Icon name="check" size={16} />}
            </button>
          ))}
        </div>
      )}
      <div className={styles.paper} data-sealed={sealed}
        onPointerDown={(event) => {
          if (!sealed || !event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          pointer.current = event.pointerId;
          sweep(event);
        }}
        onPointerMove={sweep}
        onLostPointerCapture={() => { pointer.current = null; }}
      >
        <Stamp world={letter.world} />
        {editing ? (
          <div className={styles.writing}>
            <label className={styles.name}>
              To
              <input aria-label="To" placeholder="Someone special" autoComplete="off" dir="auto"
                maxLength={LETTER_LIMITS.to} value={letter.to} onChange={(e) => change({ to: e.target.value })} />
            </label>
            <div className={styles.lines}>
              <span aria-hidden>{letter.message + " "}</span>
              <textarea aria-label="Your letter" required maxLength={LETTER_LIMITS.message}
                dir="auto" placeholder="I’ve been meaning to tell you…" value={letter.message}
                onChange={(e) => change({ message: e.target.value })} />
            </div>
            <div className={styles.sign}>
              <label className={styles.name}>
                From
                <input aria-label="From" placeholder="Your name" autoComplete="off" dir="auto"
                  maxLength={LETTER_LIMITS.from} value={letter.from} onChange={(e) => change({ from: e.target.value })} />
              </label>
              <span className={styles.count}>{letter.message.length} / {LETTER_LIMITS.message}</span>
            </div>
          </div>
        ) : (
          <div className={styles.writing}>
            <div className={styles.addressee}>To <bdi>{letter.to || "you"}</bdi></div>
            <div className={styles.lines}>
              <article aria-live="polite">
                {sealed && <span className={styles.indent} aria-hidden dir="auto">{letter.message}</span>}
                <p className={styles.ink} dir="auto" aria-hidden={sealed}>{letter.message}</p>
              </article>
            </div>
            <div className={styles.sign}>
              {letter.from && <span className={styles.ink} aria-hidden={sealed}>— <bdi>{letter.from}</bdi></span>}
            </div>
          </div>
        )}
        {sealed && <div className={styles.light} />}
      </div>
      <div aria-hidden className={styles.tape} />
    </div>
  );
}
