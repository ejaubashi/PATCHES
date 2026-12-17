"use client";

import { animate, AnimatePresence, motion, useDragControls, useMotionValue } from "motion/react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { Note, noteVars } from "@/components/note/Note";
import { BOARD_LIMITS, sanitizeNoteText, type BoardNote } from "@/domain/board";
import { NOTE_COLORS, type NoteColorId } from "@/domain/palette";
import { useElementSize, type ElementSize } from "@/hooks/useElementSize";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { scrollToId } from "@/lib/scroll";
import { useBoardStore } from "@/state/board";
import { useUiStore } from "@/state/ui";
import { emitBlast, emitRipple, toNdc } from "@/wall/stage";

const SETTLE = { type: "spring", stiffness: 300, damping: 26 } as const;

function BoardCard({ note, bounds, grid }: { note: BoardNote; bounds: ElementSize; grid: boolean }) {
  const dragControls = useDragControls();
  const swap = useBoardStore((state) => state.swap);
  const move = useBoardStore((state) => state.move);
  const peel = useBoardStore((state) => state.peel);
  const ref = useRef<HTMLDivElement>(null);
  const size = bounds.width < 520 ? 116 : 150;
  const rangeX = Math.max(1, bounds.width - size);
  const rangeY = Math.max(1, bounds.height - size);
  const x = useMotionValue(note.x * rangeX);
  const y = useMotionValue(note.y * rangeY);

  // Follow the stored position: after a drop, a resize, or a restore from storage.
  useEffect(() => {
    if (grid) return;
    const controls = [animate(x, note.x * rangeX, SETTLE), animate(y, note.y * rangeY, SETTLE)];
    return () => controls.forEach((control) => control.stop());
  }, [note.x, note.y, rangeX, rangeY, x, y, grid]);

  // A freshly stuck note sends a shockwave through the wall and scatters the heap behind it.
  useEffect(() => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || Date.now() - note.createdAt > 1500) return;
    const { x: nx, y: ny } = toNdc(rect.left + rect.width / 2, rect.top + rect.height / 2);
    emitRipple(nx, ny);
    emitBlast(nx, ny, 0.6);
  }, [note.createdAt]);

  return (
    <motion.div
      ref={ref}
      data-card={note.id}
      className={grid ? "note min-w-0" : "note group absolute left-0 top-0 cursor-grab touch-none active:cursor-grabbing"}
      style={grid ? noteVars(note.color, note.tilt / 2) : { ...noteVars(note.color, note.tilt), x, y, width: size, height: size }}
      initial={{ opacity: 0, scale: 1.5 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85, rotate: 18, transition: { duration: 0.25 } }}
      transition={{ type: "spring", stiffness: 420, damping: 20 }}
      drag
      dragControls={dragControls}
      dragListener={!grid}
      dragSnapToOrigin={grid}
      dragMomentum={false}
      whileDrag={{ scale: 1.08, zIndex: 20 }}
      onDragEnd={(event) => {
        if (!grid) return move(note.id, x.get() / rangeX, y.get() / rangeY);
        if (!("clientX" in event)) return;
        // Look underneath the lifted card to find the other grid slot.
        const target = document.elementsFromPoint(event.clientX, event.clientY)
          .find((element) => element !== ref.current && element.hasAttribute("data-card"));
        if (target instanceof HTMLElement && target.dataset.card) swap(note.id, target.dataset.card);
      }}
    >
      <div className={grid ? "note-paper min-h-36 px-3 pt-11 pb-6" : "note-paper flex flex-col p-3 pb-5"}>
        {grid && (
          <span
            aria-hidden
            className="absolute left-0 top-0 grid h-11 w-14 touch-none cursor-grab select-none place-items-center text-xl"
            onPointerDown={(event) => dragControls.start(event)}
          >
            ⠿
          </span>
        )}
        <p className="type-hand flex-1 select-none text-[0.95rem] leading-[1.2] wrap-anywhere md:text-[1.05rem]">{note.text}</p>
        <button
          type="button"
          className={grid
            ? "absolute right-0 top-0 grid size-11 place-items-center"
            : "type-label absolute right-1 top-1 grid size-7 place-items-center opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"}
          aria-label={`Peel off note: ${note.text}`}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => peel(note.id)}
        >
          ✕
        </button>
      </div>
    </motion.div>
  );
}

function Composer({ grid }: { grid: boolean }) {
  const stick = useBoardStore((state) => state.stick);
  const [text, setText] = useState("");
  const [color, setColor] = useState<NoteColorId>("yellow");
  const ready = sanitizeNoteText(text).length > 0;

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!stick(text, color)) return;
    setText("");
    if (grid) {
      document.getElementById("note-text")?.blur();
      requestAnimationFrame(() => document.getElementById("notes")?.scrollIntoView({ block: "start" }));
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col items-start gap-5">
      <Note color={color} tilt={1.5} className="w-full" paperClassName="p-5 pb-8">
        <div className="flex items-center justify-between">
          <label htmlFor="note-text" className="type-label">
            New note
          </label>
          <span className="type-label opacity-60" aria-hidden>
            {text.length}/{BOARD_LIMITS.maxChars}
          </span>
        </div>
        <textarea
          id="note-text"
          rows={3}
          maxLength={BOARD_LIMITS.maxChars}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="write a thought…"
          className="type-hand mt-3 w-full scroll-mt-[min(8rem,23svh)] resize-none bg-transparent text-[1.35rem] leading-[1.25] outline-none placeholder:text-ink/45"
        />
        <div role="radiogroup" aria-label="Note colour" className="mt-2 grid grid-cols-6 gap-1">
          {NOTE_COLORS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="radio"
              aria-checked={color === entry.id}
              aria-label={entry.label}
              className="aspect-square w-full max-w-11 rounded-(--radius-note) shadow-[inset_0_0_0_1.5px_var(--color-ink)] transition-transform duration-(--duration-fast) aria-checked:scale-110 aria-checked:shadow-[inset_0_0_0_3px_var(--color-ink)]"
              style={{ background: entry.hex }}
              onClick={() => setColor(entry.id)}
            />
          ))}
        </div>
      </Note>
      <button type="submit" className="chip" style={noteVars(color)} disabled={!ready}>
        Stick it
        <span aria-hidden>→</span>
      </button>
    </form>
  );
}

export function BoardScene() {
  const active = useUiStore((state) => state.scene === 3);
  const grid = useMediaQuery("(max-width: 900px), (pointer: coarse)");
  const notes = useBoardStore((state) => state.notes);
  const boardRef = useRef<HTMLDivElement>(null);
  const bounds = useElementSize(boardRef);

  useEffect(() => {
    void useBoardStore.persist?.rehydrate();
  }, []);

  return (
    <section id="board" data-scene aria-labelledby="board-title" className="relative px-5 pb-[26svh] pt-[max(5rem,16svh)] md:px-10">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-14">
        <div className="mx-auto flex w-full max-w-md min-w-0 flex-col gap-6">
          <Note color="orange" tilt={-2} stuck={active} paperClassName="p-5 pb-7 md:p-7 md:pb-9">
            <p className="type-label">N°004 / Yours</p>
            <h2 id="board-title" className="type-poster mt-3 text-poster">
              Your turn.
            </h2>
            <p className="type-hand mt-3 text-hand">
              {grid ? "Drag the dots to swap notes. Tap × to peel one off." : "Leave something on the wall. Drag notes around, peel off the ones you are done with."}
            </p>
            <p className="type-label mt-4 opacity-70">Saved in this browser only.</p>
          </Note>
          <Composer grid={grid} />
        </div>

        <div
          id="notes"
          ref={boardRef}
          className={grid
            ? "grid scroll-mt-24 grid-cols-2 gap-4 sm:grid-cols-3"
            : "relative min-h-[34rem]"}
          aria-label="Your notes"
        >
          <AnimatePresence key={grid ? "grid" : "free"}>
            {bounds.width > 0 && (grid ? [...notes].reverse() : notes).map((note) => (
              <BoardCard key={note.id} note={note} bounds={bounds} grid={grid} />
            ))}
          </AnimatePresence>
        </div>
      </div>

      <footer className="mx-auto mt-[14svh] flex max-w-6xl flex-wrap items-end gap-4">
        <Note color="violet" tilt={-2} paperClassName="p-4 pb-6" className="w-56">
          <p className="type-label">Made of</p>
          <p className="type-hand mt-2 text-[1rem] leading-[1.3]">Paper, light and a vertex shader. One draw call for the whole wall.</p>
        </Note>
        <Note color="green" tilt={3} paperClassName="p-4 pb-6" className="w-52">
          <p className="type-label">Built with</p>
          <p className="type-label mt-2 leading-[1.7] opacity-80">Next.js · React Three Fiber · GLSL · Motion · Lenis · Tailwind</p>
        </Note>
        <Note color="pink" tilt={-3} paperClassName="p-4 pb-6 text-center" className="w-60">
          <p>
            <span className="type-label block">Designed and created by</span>{" "}
            <span className="type-hand mt-2 inline-block -rotate-2 text-[2.4rem] leading-tight italic">
              Endy J
              <svg aria-hidden className="mx-auto -mt-1 w-32" viewBox="0 0 128 12" fill="none">
                <path d="M2 9Q54 0 125 4Q78 5 48 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
          </p>
        </Note>
        <button type="button" className="chip ml-auto -rotate-2" style={noteVars("yellow")} onClick={() => scrollToId("hero")}>
          Back to the top
          <span aria-hidden>↑</span>
        </button>
      </footer>
    </section>
  );
}
