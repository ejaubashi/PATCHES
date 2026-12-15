import { create } from "zustand";

import { DEFAULT_WORD } from "@/domain/formations";
import type { SignalId } from "@/domain/screen/signals";
import { stage } from "@/wall/stage";

export type WallStatus = "loading" | "ready" | "unsupported";

export const SCENES = [
  { id: "hero", label: "Wall" },
  { id: "screen", label: "Signal" },
  { id: "tunnel", label: "Loop" },
  { id: "board", label: "Yours" },
] as const;

interface UiState {
  /** Index into `SCENES` of the scene filling the viewport. */
  scene: number;
  /** How many of the tunnel's notes have been revealed. */
  tunnelStep: number;
  signal: SignalId;
  wall: WallStatus;
  noteCount: number;
  /** What the wall spells in the first scene. */
  word: string;
  setWord: (word: string) => void;
  setScene: (scene: number) => void;
  setTunnelStep: (step: number) => void;
  setSignal: (signal: SignalId) => void;
  setWall: (wall: WallStatus, noteCount?: number) => void;
}

export const useUiStore = create<UiState>((set) => ({
  scene: 0,
  tunnelStep: 0,
  signal: stage.signal,
  wall: "loading",
  noteCount: 1800,
  word: DEFAULT_WORD,
  setWord: (word) => {
    // Keep the word in the address bar so the wall can be shared as it is.
    const url = new URL(window.location.href);
    if (word === DEFAULT_WORD) url.searchParams.delete("say");
    else url.searchParams.set("say", word);
    window.history.replaceState(null, "", url);
    set({ word });
  },
  setScene: (scene) => set({ scene }),
  setTunnelStep: (tunnelStep) => set({ tunnelStep }),
  setSignal: (signal) => {
    stage.signal = signal;
    set({ signal });
  },
  setWall: (wall, noteCount) => set((state) => ({ wall, noteCount: noteCount ?? state.noteCount })),
}));
