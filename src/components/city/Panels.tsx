import Link from "next/link";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { ticketIcon } from "@/components/chrome/ChapterLinks";
import { usePaper } from "@/components/chrome/usePaper";
import { Icon } from "@/components/letter/Details";
import { noteVars } from "@/components/note/Note";
import { address, sameMemory, STORIES } from "@/domain/city";
import { encodeMemory, MEMORY_LIMITS, type Memory } from "@/domain/memory";
import { LIGHTS } from "./art/windows";

import styles from "./city.module.css";

const format = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const lightNames = { yellow: "Honey", orange: "Ember", pink: "Rose", violet: "Lilac", cyan: "Sky", green: "Mint" };
const colors = Object.keys(lightNames) as Memory["color"][];
const lamp = (color: Memory["color"]) => ({ "--lamp": LIGHTS[color] } as CSSProperties);

export function Dialog({ children, close }: { children: ReactNode; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog ref={dialog} className={styles.panel} aria-labelledby="window-title" onCancel={close}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className={styles.panelBody}>
        <button className={styles.close} type="button" aria-label="Close" onClick={close}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
            <path d="M4 4l12 12M4 16 16 4" />
          </svg>
        </button>
        {children}
      </div>
    </dialog>
  );
}

export function Compose({ slot, onSave, temporary }: {
  slot: number; onSave: (item: Memory) => void; temporary: boolean;
}) {
  const paper = usePaper();
  const [text, setText] = useState("");
  const [author, setAuthor] = useState("");
  const [color, setColor] = useState<Memory["color"]>("yellow");
  return (
    <form className={styles.compose} style={lamp(color)} onSubmit={event => {
      event.preventDefault();
      if (!text.trim()) return;
      const now = new Date();
      const date = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      onSave({ text: text.trim(), author: author.trim(), slot, date, color });
    }}>
      <p className={styles.kicker}>{address(slot)}</p>
      <h2 id="window-title">Light a window</h2>
      <label className={styles.message}>
        What do you want to remember?
        <textarea value={text} maxLength={MEMORY_LIMITS.text} required dir="auto"
          placeholder="Today, on the way home…" onChange={e => setText(e.target.value)} />
        <span>{text.length} / {MEMORY_LIMITS.text}</span>
      </label>
      <input aria-label="Your name" autoComplete="off" placeholder="Your name (optional)" dir="auto"
        maxLength={MEMORY_LIMITS.author} value={author} onChange={e => setAuthor(e.target.value)} />
      {paper && <p className={styles.lightHint}>Your window glows {lightNames[color].toLowerCase()} in Color mode.</p>}
      <div className={styles.swatches} role="group" aria-label="Window light">
        {colors.map(key => <button key={key} type="button" style={lamp(key)}
          onClick={() => setColor(key)} aria-label={lightNames[key]} aria-pressed={key === color}>
          {key === color && <Icon name="check" size={16} />}
        </button>)}
      </div>
      <button className={styles.primary} type="submit" disabled={!text.trim()}><span aria-hidden>✦</span> Light this window</button>
      {!temporary && <p className={styles.caption}>Saved in this browser. You choose whether to share it.</p>}
    </form>
  );
}

export function Library({ items, choose, write }: {
  items: readonly Memory[]; choose: (slot: number) => void; write: () => void;
}) {
  return (
    <>
      <p className={styles.kicker}>Saved in this browser</p>
      <h2 id="window-title">My windows</h2>
      {items.length > 0 ? (
        <ul className={styles.list}>
          {items.map(item => (
            <li key={item.slot}>
              <button type="button" onClick={() => choose(item.slot)} style={lamp(item.color)}>
                <span>{address(item.slot)}</span>
                <bdi>{item.text}</bdi>
              </button>
            </li>
          ))}
        </ul>
      ) : <p className={styles.empty}>Pick a dark window and leave a few words. Your memories will appear here.</p>}
      <button type="button" className={styles.primary} onClick={write}><span aria-hidden>✦</span> Light a window</button>
    </>
  );
}

export function BoatTicket({ onClick, follow }: { onClick: () => void; follow?: boolean }) {
  return (
    <button type="button" className={styles.ticket} style={noteVars("yellow")} onClick={onClick}>
      <svg aria-hidden width="26" height="22" viewBox="0 0 32 25" fill="none" stroke="currentColor"
        strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 10 16 1l11 9-11 5Z" fill="#ffffec" />
        <path d="M16 1v13L6 10Z" fill="currentColor" />
        <path d="M1 9l15 5 15-5-7 10H8Z" fill="#ffffec" />
        <path d="m8 19 8-5 8 5M3 23q3-2 6 0t6 0 6 0 6 0" />
      </svg>
      {follow ? "Follow the boat" : "Lost & Found · 87"}
    </button>
  );
}

export function Reader({ memory, shared, saved, onSave, onRemove, next, follow, tickets }: {
  memory: Memory; shared: boolean; saved?: Memory; onSave: (item: Memory) => void;
  onRemove: (item: Memory) => void; next: () => void; follow?: () => void; tickets: boolean;
}) {
  const [copy, setCopy] = useState<"idle" | "copied" | "manual">("idle");
  const [confirm, setConfirm] = useState(false);
  const fiction = STORIES.some(story => story.slot === memory.slot && sameMemory(story, memory));
  const url = new URL(window.location.pathname, window.location.origin);
  url.hash = follow || tickets ? `#${memory.slot + 1}` : encodeMemory(memory);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url.href);
      setCopy("copied");
    } catch {
      setCopy("manual");
    }
  }
  return (
    <div style={lamp(memory.color)} className={styles.reader}>
      <p className={styles.kicker}>{fiction ? "A fictional story" : shared ? "Shared with you" : saved ? "My windows" : "Memory"}</p>
      <h2 id="window-title">{address(memory.slot)}</h2>
      <div className={styles.postcard}>
        <time dateTime={memory.date}>{format.format(new Date(memory.date))}</time>
        <blockquote dir="auto">{memory.text}</blockquote>
        {memory.author && <p>— <bdi>{memory.author}</bdi></p>}
      </div>
      {follow && <BoatTicket onClick={follow} follow />}
      {tickets && (
        <Link href="/tickets/" className={styles.ticket} style={noteVars("pink")}>
          <svg aria-hidden width="26" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{ticketIcon}</svg>
          Two Tickets
        </Link>
      )}
      {confirm && saved ? (
        <>
          <p>Remove this memory from this browser? Shared links will still work.</p>
          <div className={styles.actions}>
            <button type="button" className={styles.secondary} onClick={() => setConfirm(false)}>Keep</button>
            <button type="button" className={styles.primary} onClick={() => onRemove(saved)}>Remove</button>
          </div>
        </>
      ) : (
        <>
          <div className={styles.actions}>
            {shared && !saved && !fiction ? (
              <button type="button" className={styles.primary} onClick={() => onSave(memory)}>Save to my city</button>
            ) : (
              <button type="button" className={follow || tickets ? styles.secondary : styles.primary} onClick={copyLink}>
                <Icon name={copy === "copied" ? "check" : "link"} size={16} />
                <span aria-live="polite">{copy === "copied" ? "Copied" : "Copy link"}</span>
              </button>
            )}
            <button type="button" className={styles.secondary} onClick={next}>Next <Icon name="next" size={16} /></button>
          </div>
          {copy === "manual" && <input readOnly aria-label="Select and copy this link" value={url.href} onFocus={e => e.target.select()} />}
          <p className={styles.caption}>{follow || tickets ? `This link opens ${memory.author}’s story.` : "Anyone with the link can read this memory."}</p>
          {saved && !shared && <button className={styles.remove} type="button" onClick={() => setConfirm(true)}>Remove memory</button>}
        </>
      )}
    </div>
  );
}
