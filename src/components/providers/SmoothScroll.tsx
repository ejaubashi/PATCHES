"use client";

import "lenis/dist/lenis.css";

import Lenis from "lenis";
import { useReducedMotion } from "motion/react";
import { useEffect } from "react";

import { setScroller } from "@/lib/scroll";
import { stage } from "@/wall/stage";

/** Eased scrolling, switched off for visitors who ask for reduced motion. */
export function SmoothScroll() {
  const reduced = useReducedMotion() ?? false;

  useEffect(() => {
    stage.reducedMotion = reduced;
    if (reduced) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.1 });
    setScroller(lenis);
    return () => {
      setScroller(null);
      lenis.destroy();
    };
  }, [reduced]);

  return null;
}
