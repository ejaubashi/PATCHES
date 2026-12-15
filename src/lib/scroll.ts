import type Lenis from "lenis";

let scroller: Lenis | null = null;

/** Registers the smooth scroller, or clears it when smooth scrolling is off. */
export function setScroller(instance: Lenis | null): void {
  scroller = instance;
}

export function scrollToId(id: string): void {
  const element = document.getElementById(id);
  if (!element) return;
  if (scroller) scroller.scrollTo(element, { duration: 1.6 });
  else element.scrollIntoView({ block: "start" });
}
