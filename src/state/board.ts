import { create } from "zustand";
import { persist } from "zustand/middleware";

import { moveNote, parseBoardNotes, peelNote, SEED_NOTES, stickNote, swapNotes, type BoardNote } from "@/domain/board";
import type { NoteColorId } from "@/domain/palette";

interface BoardState {
  notes: BoardNote[];
  /** Returns false when there was nothing to stick. */
  stick: (text: string, color: NoteColorId) => boolean;
  move: (id: string, x: number, y: number) => void;
  swap: (id: string, target: string) => void;
  peel: (id: string) => void;
}

/** The visitor's own notes. Kept in this browser's localStorage and nowhere else. */
export const useBoardStore = create<BoardState>()(
  persist(
    (set, get) => ({
      notes: [...SEED_NOTES],
      stick: (text, color) => {
        const next = stickNote(get().notes, { id: crypto.randomUUID(), text, color, now: Date.now() }, Math.random);
        if (!next) return false;
        set({ notes: next });
        return true;
      },
      move: (id, x, y) => set({ notes: moveNote(get().notes, id, x, y) }),
      swap: (id, target) => set(({ notes }) => ({ notes: swapNotes(notes, id, target) })),
      peel: (id) => set({ notes: peelNote(get().notes, id) }),
    }),
    {
      name: "patches:board",
      version: 1,
      skipHydration: true,
      partialize: (state) => ({ notes: state.notes }),
      merge: (persisted, current) => {
        const stored = (persisted as { notes?: unknown } | null)?.notes;
        return Array.isArray(stored) ? { ...current, notes: parseBoardNotes(stored) } : current;
      },
    },
  ),
);
