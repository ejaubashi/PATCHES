"use client";

import { useSyncExternalStore } from "react";

const key = "patches:art";
const listeners = new Set<() => void>();
let paper = true;
let temporary = false;

function update(next: boolean) {
  if (paper === next) return;
  paper = next;
  listeners.forEach(notify => notify());
}

function read() {
  if (temporary) return;
  try {
    update(localStorage.getItem(key) !== "color");
  } catch {
    temporary = true;
  }
}

function subscribe(notify: () => void) {
  if (!listeners.size) {
    read();
    window.addEventListener("storage", read);
  }
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (!listeners.size) window.removeEventListener("storage", read);
  };
}

export function usePaper() {
  return useSyncExternalStore(subscribe, () => paper, () => true);
}

export function setPaper(next: boolean) {
  update(next);
  try {
    localStorage.setItem(key, next ? "paper" : "color");
  } catch {
    // Keep using the selected style across chapters even if writes fail.
    temporary = true;
  }
}
