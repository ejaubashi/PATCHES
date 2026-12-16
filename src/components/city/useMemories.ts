import { useSyncExternalStore } from "react";

import { STORIES } from "@/domain/city";
import { parseMemories, parseMemory, type Memory } from "@/domain/memory";

const KEY = "patches:city";
const reserved = new Set(STORIES.map(({ slot }) => slot));
const initial = { mine: [] as readonly Memory[], temporary: false };
let snapshot = initial;
let stored: string | null = null;

function restore(value: string | null): Memory[] {
  try {
    return parseMemories(JSON.parse(value ?? "[]")).filter(({ slot }) => !reserved.has(slot));
  } catch {
    return [];
  }
}

// Keep a stable snapshot between reads. After a storage failure, keep this tab's
// copy in memory so another tab can't overwrite unsaved changes.
function read() {
  if (snapshot.temporary) return snapshot;
  try {
    const value = window.localStorage.getItem(KEY);
    if (value !== stored) {
      stored = value;
      snapshot = { mine: restore(value), temporary: false };
    }
  } catch {
    snapshot = { ...snapshot, temporary: true };
  }
  return snapshot;
}

function write(mine: Memory[]) {
  if (!snapshot.temporary) {
    try {
      const value = JSON.stringify(mine);
      window.localStorage.setItem(KEY, value);
      stored = value;
    } catch {
      snapshot = { ...snapshot, temporary: true };
    }
  }
  snapshot = { mine, temporary: snapshot.temporary };
  // Browsers only send storage events to other tabs.
  window.dispatchEvent(new Event(KEY));
}

function subscribe(update: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === KEY || event.key === null) update();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(KEY, update);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(KEY, update);
  };
}

function save(memory: Memory): boolean {
  const valid = parseMemory(memory);
  if (!valid || reserved.has(valid.slot)) return false;
  const { mine } = read();
  if (mine.some(({ slot }) => slot === valid.slot)) return false;
  write([valid, ...mine]);
  return true;
}

function remove(memory: Memory): boolean {
  const { mine } = read();
  const remaining = mine.filter(({ slot, text, author, color, date }) =>
    slot !== memory.slot || text !== memory.text || author !== memory.author || color !== memory.color || date !== memory.date,
  );
  if (remaining.length === mine.length) return false;
  write(remaining);
  return true;
}

export function useMemories() {
  const state = useSyncExternalStore(subscribe, read, () => initial);
  return { ...state, save, remove };
}
