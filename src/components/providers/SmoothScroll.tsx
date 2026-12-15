"use client";

import "lenis/dist/lenis.css";

import Lenis from "lenis";
import { useReducedMotion } from "motion/react";
import { useEffect } from "react";

import { useMediaQuery } from "@/hooks/useMediaQuery";
import { setScroller } from "@/lib/scroll";
import { stage } from "@/wall/stage";

/** Keep touch scrolling native, without Lenis' blocking touch listeners. */
export function SmoothScroll() {
  const reduced = useReducedMotion() ?? false;
  const finePointer = useMediaQuery("(pointer: fine)");

  useEffect(() => {
    stage.reducedMotion = reduced;
    if (reduced || !finePointer) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.1 });
    setScroller(lenis);
    return () => {
      setScroller(null);
      lenis.destroy();
    };
  }, [reduced, finePointer]);

  return null;
}
